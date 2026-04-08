package com.saude.repository;

import com.saude.model.SinalVital;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface SinalVitalRepository extends JpaRepository<SinalVital, Long> {

    List<SinalVital> findByPacienteIdAndTimestampAfterOrderByTimestampAsc(
            Long pacienteId, LocalDateTime desde);

    @Query("""
        SELECT sv FROM SinalVital sv
        WHERE sv.timestamp = (
            SELECT MAX(sv2.timestamp) FROM SinalVital sv2
            WHERE sv2.paciente = sv.paciente
        )
        ORDER BY sv.nivelRisco DESC, sv.timestamp DESC
    """)
    List<SinalVital> findUltimasLeiturasPorPaciente();

}
