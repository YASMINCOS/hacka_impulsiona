package com.saude.repository;

import com.saude.model.Alerta;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface AlertaRepository extends JpaRepository<Alerta, Long> {

    List<Alerta> findByPacienteIdOrderByTimestampDesc(Long pacienteId);

    @Query("""
        SELECT COUNT(a) FROM Alerta a
        WHERE a.paciente.id = :pacienteId
        AND a.tipoAlerta = :tipo
        AND a.timestamp > :desde
    """)
    long countRecentesByPacienteAndTipo(@Param("pacienteId") Long pacienteId,
                                         @Param("tipo") Alerta.TipoAlerta tipo,
                                         @Param("desde") LocalDateTime desde);

    @Query("""
        SELECT a FROM Alerta a
        WHERE a.reconhecido = false
        AND a.timestamp > :desde
        ORDER BY a.severidade DESC, a.timestamp DESC
    """)
    List<Alerta> findAlertasAtivos(@Param("desde") LocalDateTime desde);
}
