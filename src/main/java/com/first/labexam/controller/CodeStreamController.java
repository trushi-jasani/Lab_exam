package com.first.labexam.controller;

import com.first.labexam.dto.CodeStreamPayload;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Controller;

@Controller
public class CodeStreamController {

    private static final Logger log = LoggerFactory.getLogger(CodeStreamController.class);

    private final SimpMessagingTemplate messagingTemplate;

    public CodeStreamController(SimpMessagingTemplate messagingTemplate) {
        this.messagingTemplate = messagingTemplate;
    }

    /**
     * Receives live keystrokes and execution logs from student:
     * Destination: /app/stream-code
     *
     * Broadcasts live payload to professors subscribed to:
     * Destination: /topic/exam/{examId}/student/{studentId}
     */
    @MessageMapping("/stream-code")
    public void streamCode(@Payload CodeStreamPayload payload) {
        if (payload == null || payload.getExamId() == null || payload.getStudentId() == null) {
            log.warn("Received invalid code stream payload: {}", payload);
            return;
        }

        String destination = String.format("/topic/exam/%d/student/%d", payload.getExamId(), payload.getStudentId());
        
        log.debug("Broadcasting live code update to destination [{}] for question [{}]", 
                destination, payload.getQuestionId());

        messagingTemplate.convertAndSend(destination, payload);
    }
}
