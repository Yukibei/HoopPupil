package hoop.ballshow.ai.assistant.memory;

import com.fasterxml.jackson.annotation.JsonFormat;
import java.util.Date;

public class AssistantMemory
{
    public Long memoryId;
    public String title;
    public String content;
    public Long sourceMessageId;
    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    public Date updateTime;
}
