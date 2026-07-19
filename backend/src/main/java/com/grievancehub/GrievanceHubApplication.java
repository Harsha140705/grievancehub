package com.grievancehub;

import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;
import com.grievancehub.config.CloudinaryProperties;
import com.grievancehub.config.CorsProperties;
import com.grievancehub.config.EscalationProperties;
import com.grievancehub.config.GeminiProperties;
import com.grievancehub.config.JwtProperties;

@SpringBootApplication
@EnableScheduling
@EnableConfigurationProperties({
        JwtProperties.class,
        CorsProperties.class,
        GeminiProperties.class,
        CloudinaryProperties.class,
        EscalationProperties.class
})
public class GrievanceHubApplication {

    public static void main(String[] args) {
        SpringApplication.run(GrievanceHubApplication.class, args);
    }
}
