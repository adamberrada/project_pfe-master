package com.anouar.elearning.course.service;

import com.itextpdf.kernel.colors.DeviceRgb;
import com.itextpdf.kernel.geom.PageSize;
import com.itextpdf.kernel.pdf.PdfDocument;
import com.itextpdf.kernel.pdf.PdfWriter;
import com.itextpdf.kernel.pdf.canvas.PdfCanvas;
import com.itextpdf.layout.Document;
import com.itextpdf.layout.element.Paragraph;
import com.itextpdf.layout.properties.TextAlignment;
import org.springframework.stereotype.Service;

import java.io.ByteArrayOutputStream;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;

@Service
public class CertificateService {

    public byte[] generateCertificate(String learnerName, String courseName, LocalDate date) throws Exception {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        PdfWriter writer = new PdfWriter(out);
        PdfDocument pdf = new PdfDocument(writer);
        Document doc = new Document(pdf, PageSize.A4.rotate());

        PdfCanvas canvas = new PdfCanvas(pdf.addNewPage());
        canvas.setStrokeColor(new DeviceRgb(79, 70, 229))
              .setLineWidth(8)
              .rectangle(20, 20, PageSize.A4.getHeight() - 40, PageSize.A4.getWidth() - 40)
              .stroke();

        doc.add(new Paragraph("Certificate of Completion")
            .setFontSize(36).setBold().setTextAlignment(TextAlignment.CENTER)
            .setFontColor(new DeviceRgb(79, 70, 229)).setMarginTop(60));

        doc.add(new Paragraph("This certifies that")
            .setFontSize(16).setTextAlignment(TextAlignment.CENTER).setMarginTop(20));
        doc.add(new Paragraph(learnerName)
            .setFontSize(28).setBold().setTextAlignment(TextAlignment.CENTER)
            .setFontColor(new DeviceRgb(17, 24, 39)));
        doc.add(new Paragraph("has successfully completed the course")
            .setFontSize(16).setTextAlignment(TextAlignment.CENTER));
        doc.add(new Paragraph(courseName)
            .setFontSize(22).setBold().setTextAlignment(TextAlignment.CENTER)
            .setFontColor(new DeviceRgb(79, 70, 229)));
        doc.add(new Paragraph("Issued on: " + date.format(DateTimeFormatter.ofPattern("MMMM d, yyyy")))
            .setFontSize(14).setTextAlignment(TextAlignment.CENTER).setMarginTop(30)
            .setFontColor(new DeviceRgb(107, 114, 128)));

        doc.close();
        return out.toByteArray();
    }
}
