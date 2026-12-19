package hoop.ballshow.ai.assistant.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

import java.io.Serializable;
import java.util.List;

@JsonIgnoreProperties(ignoreUnknown = true)
public class AssistantAgentContext implements Serializable
{
    private static final long serialVersionUID = 1L;

    private List<AssistantCapabilitySummary> capabilities;
    private List<AssistantPageSummary> pages;
    private List<AssistantScriptSummary> scripts;
    private String currentPage;
    private String currentPageTitle;
    private List<AssistantPageElementSummary> pageElements;
    private String lastResult;
    private String taskTarget;
    private AssistantSuggestedScript suggestedScript;
    private List<String> matchedCapabilities;
    private List<AssistantUserAttachment> userAttachments;
    private AssistantAttachmentIntent attachmentIntent;

    public List<AssistantCapabilitySummary> getCapabilities()
    {
        return capabilities;
    }

    public void setCapabilities(List<AssistantCapabilitySummary> capabilities)
    {
        this.capabilities = capabilities;
    }

    public List<AssistantPageSummary> getPages()
    {
        return pages;
    }

    public void setPages(List<AssistantPageSummary> pages)
    {
        this.pages = pages;
    }

    public List<AssistantScriptSummary> getScripts()
    {
        return scripts;
    }

    public void setScripts(List<AssistantScriptSummary> scripts)
    {
        this.scripts = scripts;
    }

    public String getCurrentPage()
    {
        return currentPage;
    }

    public void setCurrentPage(String currentPage)
    {
        this.currentPage = currentPage;
    }

    public String getCurrentPageTitle()
    {
        return currentPageTitle;
    }

    public void setCurrentPageTitle(String currentPageTitle)
    {
        this.currentPageTitle = currentPageTitle;
    }

    public List<AssistantPageElementSummary> getPageElements()
    {
        return pageElements;
    }

    public void setPageElements(List<AssistantPageElementSummary> pageElements)
    {
        this.pageElements = pageElements;
    }

    public String getLastResult()
    {
        return lastResult;
    }

    public void setLastResult(String lastResult)
    {
        this.lastResult = lastResult;
    }

    public String getTaskTarget()
    {
        return taskTarget;
    }

    public void setTaskTarget(String taskTarget)
    {
        this.taskTarget = taskTarget;
    }

    public AssistantSuggestedScript getSuggestedScript()
    {
        return suggestedScript;
    }

    public void setSuggestedScript(AssistantSuggestedScript suggestedScript)
    {
        this.suggestedScript = suggestedScript;
    }

    public List<String> getMatchedCapabilities()
    {
        return matchedCapabilities;
    }

    public void setMatchedCapabilities(List<String> matchedCapabilities)
    {
        this.matchedCapabilities = matchedCapabilities;
    }

    public List<AssistantUserAttachment> getUserAttachments()
    {
        return userAttachments;
    }

    public void setUserAttachments(List<AssistantUserAttachment> userAttachments)
    {
        this.userAttachments = userAttachments;
    }

    public AssistantAttachmentIntent getAttachmentIntent()
    {
        return attachmentIntent;
    }

    public void setAttachmentIntent(AssistantAttachmentIntent attachmentIntent)
    {
        this.attachmentIntent = attachmentIntent;
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    public static final class AssistantPageSummary implements Serializable
    {
        private static final long serialVersionUID = 1L;

        private String title;
        private String route;

        public String getTitle()
        {
            return title;
        }

        public void setTitle(String title)
        {
            this.title = title;
        }

        public String getRoute()
        {
            return route;
        }

        public void setRoute(String route)
        {
            this.route = route;
        }
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    public static final class AssistantCapabilitySummary implements Serializable
    {
        private static final long serialVersionUID = 1L;

        private String key;
        private String description;
        private String tags;
        private String route;
        private String input;
        private String output;
        private String riskLevel;
        private Boolean requiresConfirm;
        private List<String> safeButtons;

        public String getKey()
        {
            return key;
        }

        public void setKey(String key)
        {
            this.key = key;
        }

        public String getDescription()
        {
            return description;
        }

        public void setDescription(String description)
        {
            this.description = description;
        }

        public String getTags()
        {
            return tags;
        }

        public void setTags(String tags)
        {
            this.tags = tags;
        }

        public String getRoute()
        {
            return route;
        }

        public void setRoute(String route)
        {
            this.route = route;
        }

        public String getInput()
        {
            return input;
        }

        public void setInput(String input)
        {
            this.input = input;
        }

        public String getOutput()
        {
            return output;
        }

        public void setOutput(String output)
        {
            this.output = output;
        }

        public String getRiskLevel()
        {
            return riskLevel;
        }

        public void setRiskLevel(String riskLevel)
        {
            this.riskLevel = riskLevel;
        }

        public Boolean getRequiresConfirm()
        {
            return requiresConfirm;
        }

        public void setRequiresConfirm(Boolean requiresConfirm)
        {
            this.requiresConfirm = requiresConfirm;
        }

        public List<String> getSafeButtons()
        {
            return safeButtons;
        }

        public void setSafeButtons(List<String> safeButtons)
        {
            this.safeButtons = safeButtons;
        }

    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    public static final class AssistantScriptSummary implements Serializable
    {
        private static final long serialVersionUID = 1L;

        private String scriptKey;
        private String goal;
        private String triggers;
        private Integer stepCount;

        public String getScriptKey()
        {
            return scriptKey;
        }

        public void setScriptKey(String scriptKey)
        {
            this.scriptKey = scriptKey;
        }

        public String getGoal()
        {
            return goal;
        }

        public void setGoal(String goal)
        {
            this.goal = goal;
        }

        public String getTriggers()
        {
            return triggers;
        }

        public void setTriggers(String triggers)
        {
            this.triggers = triggers;
        }

        public Integer getStepCount()
        {
            return stepCount;
        }

        public void setStepCount(Integer stepCount)
        {
            this.stepCount = stepCount;
        }
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    public static final class AssistantUserAttachment implements Serializable
    {
        private static final long serialVersionUID = 1L;

        private String attachmentId;
        private String name;
        private String kind;
        private String mimeType;
        private Long size;

        public String getAttachmentId()
        {
            return attachmentId;
        }

        public void setAttachmentId(String attachmentId)
        {
            this.attachmentId = attachmentId;
        }

        public String getName()
        {
            return name;
        }

        public void setName(String name)
        {
            this.name = name;
        }

        public String getKind()
        {
            return kind;
        }

        public void setKind(String kind)
        {
            this.kind = kind;
        }

        public String getMimeType()
        {
            return mimeType;
        }

        public void setMimeType(String mimeType)
        {
            this.mimeType = mimeType;
        }

        public Long getSize()
        {
            return size;
        }

        public void setSize(Long size)
        {
            this.size = size;
        }
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    public static final class AssistantAttachmentIntent implements Serializable
    {
        private static final long serialVersionUID = 1L;

        private String mode;
        private String reason;
        private String guidance;

        public String getMode()
        {
            return mode;
        }

        public void setMode(String mode)
        {
            this.mode = mode;
        }

        public String getReason()
        {
            return reason;
        }

        public void setReason(String reason)
        {
            this.reason = reason;
        }

        public String getGuidance()
        {
            return guidance;
        }

        public void setGuidance(String guidance)
        {
            this.guidance = guidance;
        }
    }
}
