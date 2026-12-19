package hoop.ballshow.ai.assistant.support;

import hoop.ballshow.common.utils.StringUtils;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

public class AssistantStreamChunker
{
    private static final int DEFAULT_CHUNK_SIZE = 24;

    private AssistantStreamChunker()
    {
    }

    public static List<String> split(String text)
    {
        if (!StringUtils.hasText(text))
        {
            return Collections.emptyList();
        }
        List<String> chunks = new ArrayList<String>();
        for (int start = 0; start < text.length(); start += DEFAULT_CHUNK_SIZE)
        {
            int end = Math.min(start + DEFAULT_CHUNK_SIZE, text.length());
            chunks.add(text.substring(start, end));
        }
        return chunks;
    }
}
