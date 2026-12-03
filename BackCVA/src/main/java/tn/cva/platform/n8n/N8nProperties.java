package tn.cva.platform.n8n;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

@Component
@ConfigurationProperties(prefix = "n8n")
public class N8nProperties {
    private String validationWebhookUrl = "http://localhost:5678/webhook/cva-validation";
    private String rapportWebhookUrl = "http://localhost:5678/webhook/cva-rapport";
    private boolean enabled = true;

    public String getValidationWebhookUrl() { return validationWebhookUrl; }
    public void setValidationWebhookUrl(String v) { this.validationWebhookUrl = v; }
    public String getRapportWebhookUrl() { return rapportWebhookUrl; }
    public void setRapportWebhookUrl(String v) { this.rapportWebhookUrl = v; }
    public boolean isEnabled() { return enabled; }
    public void setEnabled(boolean v) { this.enabled = v; }
}
