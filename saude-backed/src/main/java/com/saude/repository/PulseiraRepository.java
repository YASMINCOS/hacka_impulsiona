package com.saude.repository;

import com.saude.model.Pulseira;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface PulseiraRepository extends JpaRepository<Pulseira, Long> {

    Optional<Pulseira> findByCodigo(String codigo);

    List<Pulseira> findByStatus(Pulseira.StatusPulseira status);

    boolean existsByCodigo(String codigo);

    Optional<Pulseira> findByPacienteVinculadoId(Long pacienteId);
}
