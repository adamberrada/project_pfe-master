package com.anouar.elearning.notification.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.client.RestClient;

@Configuration
public class RestClientConfig {

    @Bean
    public RestClient authServiceRestClient(@Value("${elearning.auth-service.url}") String authServiceUrl) {
        return RestClient.builder()
                .baseUrl(authServiceUrl)
                .build();
    }
}
