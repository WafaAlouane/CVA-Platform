package tn.cva.platform.service;

import com.itextpdf.kernel.colors.ColorConstants;
import com.itextpdf.kernel.geom.PageSize;
import com.itextpdf.kernel.pdf.PdfDocument;
import com.itextpdf.kernel.pdf.PdfWriter;
import com.itextpdf.layout.Document;
import com.itextpdf.layout.element.Cell;
import com.itextpdf.layout.element.Paragraph;
import com.itextpdf.layout.element.Table;
import lombok.RequiredArgsConstructor;
import org.apache.commons.csv.CSVFormat;
import org.apache.commons.csv.CSVPrinter;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.cva.platform.domain.ActivityData;
import tn.cva.platform.domain.User;
import tn.cva.platform.exception.ResourceNotFoundException;
import tn.cva.platform.repository.ActivityDataRepository;
import tn.cva.platform.repository.UserRepository;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.OutputStreamWriter;
import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;

@Service
@RequiredArgsConstructor
public class ExportService {

    private final ActivityDataRepository activityDataRepository;
    private final UserRepository userRepository;

    private List<ActivityData> getVisibleData(String userEmail, Long campaignId) {
        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new ResourceNotFoundException("Utilisateur non trouvé : " + userEmail));

        return switch (user.getRole()) {
            case SUPERADMIN, PFN -> campaignId != null
                    ? activityDataRepository.findByCampaignId(campaignId)
                    : activityDataRepository.findAll();
            case PFS -> {
                if (user.getIpccSector() == null) yield List.of();
                yield campaignId != null
                        ? activityDataRepository.findByFlux_IpccSector_IdAndCampaignId(
                                user.getIpccSector().getId(), campaignId)
                        : activityDataRepository.findByFlux_IpccSector_Id(user.getIpccSector().getId());
            }
            case ACTOR_A, ACTOR_B, ACTOR_C -> campaignId != null
                    ? activityDataRepository.findByCreatedByIdAndCampaignId(user.getId(), campaignId)
                    : activityDataRepository.findByCreatedById(user.getId());
        };
    }

    @Transactional(readOnly = true)
    public byte[] exportCsv(String userEmail, Long campaignId) throws IOException {
        List<ActivityData> data = getVisibleData(userEmail, campaignId);

        ByteArrayOutputStream out = new ByteArrayOutputStream();
        try (CSVPrinter printer = new CSVPrinter(
                new OutputStreamWriter(out, StandardCharsets.UTF_8),
                CSVFormat.DEFAULT.builder()
                        .setHeader("ID", "Campagne", "Flux", "Secteur IPCC",
                                "Valeur L0", "Unité", "Méthode",
                                "Statut", "Créé par", "Validé par", "Date validation")
                        .build())) {
            for (ActivityData ad : data) {
                printer.printRecord(
                        ad.getId(),
                        ad.getCampaign().getName(),
                        ad.getFlux().getName(),
                        ad.getFlux().getIpccSector() != null
                                ? ad.getFlux().getIpccSector().getNameFr() : "",
                        ad.getValueL0(),
                        ad.getUnit(),
                        ad.getMethod() != null ? ad.getMethod().name() : "",
                        ad.getStatus().name(),
                        ad.getCreatedBy() != null ? ad.getCreatedBy().getFullName() : "",
                        ad.getValidatedBy() != null ? ad.getValidatedBy().getFullName() : "",
                        ad.getValidatedAt() != null ? ad.getValidatedAt().toString() : ""
                );
            }
        }
        return out.toByteArray();
    }

    @Transactional(readOnly = true)
    public byte[] exportPdf(String userEmail, Long campaignId) throws IOException {
        List<ActivityData> data = getVisibleData(userEmail, campaignId);

        ByteArrayOutputStream out = new ByteArrayOutputStream();
        PdfWriter writer = new PdfWriter(out);
        PdfDocument pdf = new PdfDocument(writer);
        Document document = new Document(pdf, PageSize.A4.rotate());

        document.add(new Paragraph("Rapport CVA — Données d'Inventaire GES")
                .setFontSize(16).setBold());
        document.add(new Paragraph("Conforme BTR/UNFCCC — Tunisie")
                .setFontSize(10));
        document.add(new Paragraph(" "));

        float[] widths = {1, 2, 2, 2, 1.5f, 1, 1.5f, 1.5f};
        Table table = new Table(widths).useAllAvailableWidth();

        String[] headers = {"ID", "Campagne", "Flux", "Secteur IPCC",
                "Valeur L0", "Unité", "Statut", "Validé par"};
        for (String h : headers) {
            table.addHeaderCell(new Cell()
                    .add(new Paragraph(h).setBold())
                    .setBackgroundColor(ColorConstants.LIGHT_GRAY));
        }

        for (ActivityData ad : data) {
            table.addCell(ad.getId().toString());
            table.addCell(ad.getCampaign().getName());
            table.addCell(ad.getFlux().getName());
            table.addCell(ad.getFlux().getIpccSector() != null
                    ? ad.getFlux().getIpccSector().getNameFr() : "—");
            table.addCell(ad.getValueL0().toPlainString());
            table.addCell(ad.getUnit() != null ? ad.getUnit() : "—");
            table.addCell(ad.getStatus().name());
            table.addCell(ad.getValidatedBy() != null
                    ? ad.getValidatedBy().getFullName() : "—");
        }

        document.add(table);
        document.add(new Paragraph(" "));
        document.add(new Paragraph("Exporté le : " +
                LocalDateTime.now().format(DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm")))
                .setFontSize(8).setItalic());

        document.close();
        return out.toByteArray();
    }
}
