package tn.cva.platform.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import tn.cva.platform.domain.enums.UserRole;

/**
 * Envoi d'e-mails transactionnels (identifiants de connexion). Toujours asynchrone
 * et non-bloquant : un échec d'envoi n'affecte jamais la création du compte, il est
 * seulement tracé dans les logs (WARN).
 */
@Slf4j
@Service
public class EmailService {

    private final JavaMailSender mailSender;
    private final String frontendUrl;
    private final String fromAddress;

    public EmailService(JavaMailSender mailSender,
                         @Value("${app.frontend-url}") String frontendUrl,
                         @Value("${spring.mail.username}") String fromAddress) {
        this.mailSender = mailSender;
        this.frontendUrl = frontendUrl;
        this.fromAddress = fromAddress;
    }

    @Async
    public void sendCredentials(String toEmail, String tempPassword, UserRole role) {
        try {
            SimpleMailMessage message = new SimpleMailMessage();
            message.setFrom(fromAddress);
            message.setTo(toEmail);
            message.setSubject("Votre compte CVA Platform a été créé");
            message.setText(
                    "Bonjour,\n\n" +
                    "Un compte vous a été créé sur la plateforme CVA (rôle : " + role.getLabel() + ").\n\n" +
                    "Identifiants de connexion :\n" +
                    "  E-mail : " + toEmail + "\n" +
                    "  Mot de passe temporaire : " + tempPassword + "\n\n" +
                    "Connectez-vous ici : " + frontendUrl + "\n\n" +
                    "Pour des raisons de sécurité, il vous sera demandé de changer ce mot de passe " +
                    "dès votre première connexion.\n\n" +
                    "Cordialement,\n" +
                    "L'équipe CVA Platform"
            );
            mailSender.send(message);
        } catch (Exception e) {
            log.warn("Échec de l'envoi de l'e-mail d'identifiants à {} : {}", toEmail, e.getMessage(), e);
        }
    }
}
