package com.saude.repository;

import com.saude.model.Triagem;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface TriagemRepository extends JpaRepository<Triagem, Long> {
    Optional<Triagem> findByPacienteId(Long pacienteId);
}
