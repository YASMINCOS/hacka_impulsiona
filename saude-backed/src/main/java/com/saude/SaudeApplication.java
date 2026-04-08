package com.saude;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class SaudeApplication {
    public static void main(String[] args) {
        SpringApplication.run(SaudeApplication.class, args);
    }
}
