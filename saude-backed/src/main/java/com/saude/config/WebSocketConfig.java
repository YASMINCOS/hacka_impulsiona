package com.saude.config;

import com.saude.websocket.AlertaWebSocketHandler;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.socket.config.annotation.*;

@Configuration
@EnableWebSocket
@RequiredArgsConstructor
public class WebSocketConfig implements WebSocketConfigurer {

    private final AlertaWebSocketHandler alertaWebSocketHandler;

    @Override
    public void registerWebSocketHandlers(WebSocketHandlerRegistry registry) {
        registry.addHandler(alertaWebSocketHandler, "/ws/monitor")
                .setAllowedOrigins("*"); // Em produção, restringir domínio
    }
}
