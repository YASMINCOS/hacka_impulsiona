package com.saude.service;

import ca.uhn.fhir.context.FhirContext;
import ca.uhn.fhir.rest.api.MethodOutcome;
import ca.uhn.fhir.rest.client.api.IGenericClient;
import com.saude.dto.FhirPatientData;
import com.saude.model.Paciente;
import com.saude.model.Triagem;
import lombok.extern.slf4j.Slf4j;
import org.hl7.fhir.r4.model.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;


@Service
@Slf4j
public class FhirService {

    @Value("${saude.fhir.server-url}")
    private String fhirServerUrl;

    @Value("${saude.fhir.enabled:false}")
    private boolean fhirEnabled;

    private final FhirContext fhirContext = FhirContext.forR4();

    /**
     * Busca dados do paciente no servidor FHIR pelo ID.
     * Retorna dados de triagem enriquecidos com histórico do prontuário.
     */
    public Optional<FhirPatientData> buscarDadosPaciente(String fhirPatientId) {
        if (!fhirEnabled || fhirPatientId == null) {
            log.debug("FHIR desativado ou ID nulo - retornando mock");
            return Optional.of(gerarMock(fhirPatientId));
        }

        try {
            IGenericClient client = fhirContext.newRestfulGenericClient(fhirServerUrl);

            // Buscar recurso Patient
            Patient patient = client.read()
                    .resource(Patient.class)
                    .withId(fhirPatientId)
                    .execute();

            // Buscar Observations (exames e sinais vitais históricos)
            Bundle obsBundle = client.search()
                    .forResource(Observation.class)
                    .where(Observation.PATIENT.hasId(fhirPatientId))
                    .count(20)
                    .returnBundle(Bundle.class)
                    .execute();

            // Buscar Conditions (diagnósticos / comorbidades)
            Bundle condBundle = client.search()
                    .forResource(Condition.class)
                    .where(Condition.PATIENT.hasId(fhirPatientId))
                    .returnBundle(Bundle.class)
                    .execute();

            // Buscar MedicationRequest (medicamentos)
            Bundle medBundle = client.search()
                    .forResource(MedicationRequest.class)
                    .where(MedicationRequest.PATIENT.hasId(fhirPatientId))
                    .returnBundle(Bundle.class)
                    .execute();

            return Optional.of(mapearParaDto(patient, obsBundle, condBundle, medBundle));

        } catch (Exception e) {
            log.error("Erro ao buscar dados FHIR para paciente {}: {}", fhirPatientId, e.getMessage());
            return Optional.empty();
        }
    }

    /**
     * Publica um Observation no servidor FHIR com os sinais vitais capturados.
     * Permite que outros sistemas (TrakCare, etc.) visualizem os dados.
     */
    public String publicarSinalVitalFhir(com.saude.model.SinalVital sv) {
        if (!fhirEnabled) {
            log.debug("FHIR desativado - não publicando sinal vital");
            return "mock-observation-id";
        }

        try {
            IGenericClient client = fhirContext.newRestfulGenericClient(fhirServerUrl);

            Observation obs = new Observation();
            obs.setStatus(Observation.ObservationStatus.FINAL);

            // LOINC code para painel de sinais vitais
            obs.getCode().addCoding()
                    .setSystem("http://loinc.org")
                    .setCode("85353-1")
                    .setDisplay("Vital signs panel");

            // Referência ao paciente
            if (sv.getPaciente() != null && sv.getPaciente().getFhirPatientId() != null) {
                obs.setSubject(new Reference("Patient/" + sv.getPaciente().getFhirPatientId()));
            }

            // Adicionar componentes (cada sinal vital como component)
            if (sv.getFreqCardiaca() != null) {
                obs.addComponent()
                        .getCode().addCoding()
                        .setSystem("http://loinc.org")
                        .setCode("8867-4")
                        .setDisplay("Heart rate");
                obs.getComponentFirstRep().setValue(
                        new Quantity().setValue(sv.getFreqCardiaca()).setUnit("bpm"));
            }

            MethodOutcome outcome = client.create().resource(obs).execute();
            return outcome.getId().getIdPart();

        } catch (Exception e) {
            log.error("Erro ao publicar Observation FHIR: {}", e.getMessage());
            return null;
        }
    }

    // ─── Mapeamento ──────────────────────────────────────────────────────

    private FhirPatientData mapearParaDto(Patient patient, Bundle obs, Bundle cond, Bundle med) {
        String nome = patient.hasName() ? patient.getNameFirstRep().getNameAsSingleString() : "Desconhecido";
        String nascimento = patient.hasBirthDate() ? patient.getBirthDateElement().getValueAsString() : null;

        List<String> comorbidades = cond.getEntry().stream()
                .map(e -> (Condition) e.getResource())
                .map(c -> c.hasCode() ? c.getCode().getCodingFirstRep().getDisplay() : "sem descrição")
                .toList();

        List<String> medicamentos = med.getEntry().stream()
                .map(e -> (MedicationRequest) e.getResource())
                .map(m -> m.hasMedicationCodeableConcept()
                        ? m.getMedicationCodeableConcept().getCodingFirstRep().getDisplay()
                        : "medicamento sem nome")
                .toList();

        return new FhirPatientData(nome, nascimento, comorbidades, medicamentos);
    }

    private FhirPatientData gerarMock(String id) {
        return new FhirPatientData(
                "Paciente Mock FHIR",
                "1975-06-15",
                List.of("Hipertensão arterial sistêmica", "Diabetes mellitus tipo 2"),
                List.of("Metformina 850mg 2x/dia", "Enalapril 10mg 1x/dia", "AAS 100mg 1x/dia")
        );
    }
}
