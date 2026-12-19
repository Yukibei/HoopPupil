package hoop.ballshow.ai.automanifest.dto;

import java.io.Serializable;
import java.util.ArrayList;
import java.util.List;

/**
 * Auto-Manifest W1 多模态视觉感知响应。
 */
public class AutoManifestVisionResponse implements Serializable
{
    private static final long serialVersionUID = 1L;

    private String status;
    private String model;
    private String pageSummary;
    private String rawText;
    private List<AutoManifestVisionElement> elements = new ArrayList<>();
    private List<String> errors = new ArrayList<>();

    public static AutoManifestVisionResponse failed(List<String> errors)
    {
        AutoManifestVisionResponse response = new AutoManifestVisionResponse();
        response.setStatus("failed");
        response.setErrors(errors);
        return response;
    }

    public String getStatus()
    {
        return status;
    }

    public void setStatus(String status)
    {
        this.status = status;
    }

    public String getModel()
    {
        return model;
    }

    public void setModel(String model)
    {
        this.model = model;
    }

    public String getPageSummary()
    {
        return pageSummary;
    }

    public void setPageSummary(String pageSummary)
    {
        this.pageSummary = pageSummary;
    }

    public String getRawText()
    {
        return rawText;
    }

    public void setRawText(String rawText)
    {
        this.rawText = rawText;
    }

    public List<AutoManifestVisionElement> getElements()
    {
        return elements;
    }

    public void setElements(List<AutoManifestVisionElement> elements)
    {
        this.elements = elements == null ? new ArrayList<>() : elements;
    }

    public List<String> getErrors()
    {
        return errors;
    }

    public void setErrors(List<String> errors)
    {
        this.errors = errors == null ? new ArrayList<>() : errors;
    }
}
