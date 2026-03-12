package tn.cva.platform;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.data.jpa.repository.config.EnableJpaAuditing;

@SpringBootApplication
@EnableJpaAuditing
public class CvaPlatformApplication {

    public static void main(String[] args) {
        SpringApplication.run(CvaPlatformApplication.class, args);
    }
}
