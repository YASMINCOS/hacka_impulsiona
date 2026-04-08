package com.saude.service;

import com.saude.dto.CadastroUsuarioRequest;
import com.saude.model.Usuario;
import com.saude.repository.UsuarioRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
@Slf4j
public class UsuarioService {

    private final UsuarioRepository usuarioRepository;

    @Transactional
    public Usuario cadastrar(CadastroUsuarioRequest req) {
        if (usuarioRepository.existsByLogin(req.login())) {
            throw new IllegalArgumentException("Login já cadastrado: " + req.login());
        }

        Usuario usuario = Usuario.builder()
                .nome(req.nome())
                .login(req.login())
                // Em produção: usar BCryptPasswordEncoder.encode(req.senha())
                .senha(req.senha())
                .registroProfissional(req.registroProfissional())
                .perfil(Usuario.PerfilUsuario.valueOf(req.perfil()))
                .status(Usuario.StatusUsuario.ATIVO)
                .build();

        log.info("Usuário cadastrado: {} ({})", usuario.getNome(), usuario.getPerfil());
        return usuarioRepository.save(usuario);
    }

    public List<Usuario> listarTodos() {
        return usuarioRepository.findAll();
    }

    public Usuario buscarPorId(Long id) {
        return usuarioRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Usuário não encontrado: " + id));
    }

    @Transactional
    public void inativar(Long id) {
        Usuario u = buscarPorId(id);
        u.setStatus(Usuario.StatusUsuario.INATIVO);
        usuarioRepository.save(u);
        log.info("Usuário {} inativado.", u.getNome());
    }
}
