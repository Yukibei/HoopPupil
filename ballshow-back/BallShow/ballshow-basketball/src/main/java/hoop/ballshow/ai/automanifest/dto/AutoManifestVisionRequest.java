package hoop.ballshow.ai.automanifest.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

import java.io.Serializable;
import java.util.ArrayList;
import java.util.List;

/**
 * Auto-Manifest W1 多模态视觉感知请求。
 */
@JsonIgnoreProperties(ignoreUnknown = true)
public class AutoManifestVisionRequest implements Serializable
{
    private static final long serialVersionUID = 1L;

    private String url;
    private String route;
    private String title;
    private String screenshotBase64;
    private String domSnapshot;
    private String promptHint;
    private String model;
    private List<AutoManifestDomElement> domElements = new ArrayList<>();

    public String getUrl()
    {
        return url;
    }

    public void setUrl(String url)
    {
        this.url = url;
    }

    public String getRoute()
    {
        return route;
    }

    public void setRoute(String route)
    {
        this.route = route;
    }

    public String getTitle()
    {
        return title;
    }

    public void setTitle(String title)
    {
        this.title = title;
    }

    public String getScreenshotBase64()
    {
        return screenshotBase64;
    }

    public void setScreenshotBase64(String screenshotBase64)
    {
        this.screenshotBase64 = screenshotBase64;
    }

    public String getDomSnapshot()
    {
        return domSnapshot;
    }

    public void setDomSnapshot(String domSnapshot)
    {
        this.domSnapshot = domSnapshot;
    }

    public String getPromptHint()
    {
        return promptHint;
    }

    public void setPromptHint(String promptHint)
    {
        this.promptHint = promptHint;
    }

    public String getModel()
    {
        return model;
    }

    public void setModel(String model)
    {
        this.model = model;
    }

    public List<AutoManifestDomElement> getDomElements()
    {
        return domElements;
    }

    public void setDomElements(List<AutoManifestDomElement> domElements)
    {
        this.domElements = domElements == null ? new ArrayList<>() : domElements;
    }
}
