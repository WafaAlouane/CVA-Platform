package tn.cva.platform;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.data.jpa.repository.config.EnableJpaAuditing;
import org.springframework.data.web.config.EnableSpringDataWebSupport;
import org.springframework.scheduling.annotation.EnableAsync;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableJpaAuditing
@EnableSpringDataWebSupport
@EnableScheduling
@EnableAsync
public class CvaPlatformApplication {

    public static void main(String[] args) {
        SpringApplication.run(CvaPlatformApplication.class, args);
    }
}
