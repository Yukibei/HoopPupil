package hoop.ballshow.ai.automanifest.dto;

import java.io.Serializable;

/**
 * Auto-Manifest W1 捕获到的页面 DOM 元素摘要。
 */
public class AutoManifestDomElement implements Serializable
{
    private static final long serialVersionUID = 1L;

    private String key;
    private String tagName;
    private String role;
    private String label;
    private String text;
    private String testId;
    private String ariaLabel;
    private String selector;
    private Double x;
    private Double y;
    private Double width;
    private Double height;

    public String getKey()
    {
        return key;
    }

    public void setKey(String key)
    {
        this.key = key;
    }

    public String getTagName()
    {
        return tagName;
    }

    public void setTagName(String tagName)
    {
        this.tagName = tagName;
    }

    public String getRole()
    {
        return role;
    }

    public void setRole(String role)
    {
        this.role = role;
    }

    public String getLabel()
    {
        return label;
    }

    public void setLabel(String label)
    {
        this.label = label;
    }

    public String getText()
    {
        return text;
    }

    public void setText(String text)
    {
        this.text = text;
    }

    public String getTestId()
    {
        return testId;
    }

    public void setTestId(String testId)
    {
        this.testId = testId;
    }

    public String getAriaLabel()
    {
        return ariaLabel;
    }

    public void setAriaLabel(String ariaLabel)
    {
        this.ariaLabel = ariaLabel;
    }

    public String getSelector()
    {
        return selector;
    }

    public void setSelector(String selector)
    {
        this.selector = selector;
    }

    public Double getX()
    {
        return x;
    }

    public void setX(Double x)
    {
        this.x = x;
    }

    public Double getY()
    {
        return y;
    }

    public void setY(Double y)
    {
        this.y = y;
    }

    public Double getWidth()
    {
        return width;
    }

    public void setWidth(Double width)
    {
        this.width = width;
    }

    public Double getHeight()
    {
        return height;
    }

    public void setHeight(Double height)
    {
        this.height = height;
    }
}
