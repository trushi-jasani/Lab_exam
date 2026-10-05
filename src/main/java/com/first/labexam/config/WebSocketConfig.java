package com.first.labexam.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.messaging.simp.config.MessageBrokerRegistry;
import org.springframework.web.socket.config.annotation.EnableWebSocketMessageBroker;
import org.springframework.web.socket.config.annotation.StompEndpointRegistry;
import org.springframework.web.socket.config.annotation.WebSocketMessageBrokerConfigurer;

@Configuration
@EnableWebSocketMessageBroker
public class WebSocketConfig implements WebSocketMessageBrokerConfigurer {

    @Override
    public void configureMessageBroker(MessageBrokerRegistry registry) {
        // Topic prefix for messages going to clients (Professor subscribers)
        registry.enableSimpleBroker("/topic");

        // Application prefix for messages coming from clients (Student publishers)
        registry.setApplicationDestinationPrefixes("/app");
    }

    @Override
    public void registerStompEndpoints(StompEndpointRegistry registry) {
        // Raw WebSocket endpoint with CORS support
        registry.addEndpoint("/ws-labexam")
                .setAllowedOriginPatterns("http://localhost:5173", "http://127.0.0.1:5173", "*");

        // SockJS fallback support
        registry.addEndpoint("/ws-labexam")
                .setAllowedOriginPatterns("http://localhost:5173", "http://127.0.0.1:5173", "*")
                .withSockJS();
    }
}
