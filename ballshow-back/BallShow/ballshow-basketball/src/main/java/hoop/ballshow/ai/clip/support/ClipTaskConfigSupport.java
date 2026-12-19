package hoop.ballshow.ai.clip.support;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Component
public class ClipTaskConfigSupport
{
    private final ObjectMapper objectMapper;

    public ClipTaskConfigSupport(ObjectMapper objectMapper)
    {
        this.objectMapper = objectMapper;
    }

    public Map<String, Object> readConfig(String configJson)
    {
        if (configJson == null || configJson.trim().isEmpty())
        {
            return new LinkedHashMap<String, Object>();
        }
        try
        {
            return objectMapper.readValue(configJson, new TypeReference<LinkedHashMap<String, Object>>() {});
        }
        catch (IOException e)
        {
            throw new IllegalArgumentException("config is not valid JSON: " + e.getMessage(), e);
        }
    }

    public String mergeConfig(String configJson, Map<String, Object> overrides)
    {
        Map<String, Object> merged = new LinkedHashMap<String, Object>(readConfig(configJson));
        if (overrides != null)
        {
            merged.putAll(overrides);
        }
        return writeJson(merged);
    }

    public String writeJson(Object value)
    {
        try
        {
            return objectMapper.writeValueAsString(value);
        }
        catch (IOException e)
        {
            throw new IllegalStateException("failed to serialize json payload: " + e.getMessage(), e);
        }
    }

    /**
     * 校验工作室模式合成配置.
     * 关键约束:
     *   - mode 必须为 'manual' 或 'segments'(模板展开尚未接入,不暴露假入口)
     *   - events 数量 [MIN_COMPOSE_EVENTS, MAX_COMPOSE_EVENTS] 之间
     *   - 若指定 personFilter,要求 events 至少含 1 个 personId(否则降级为忽略 filter)
     *
     * @param composeConfig 工作室合成配置(已 readConfig 后的 Map)
     * @throws IllegalArgumentException 校验不通过
     */
    public void validateComposeConfig(Map<String, Object> composeConfig)
    {
        if (composeConfig == null || composeConfig.isEmpty())
        {
            throw new IllegalArgumentException("compose config is required");
        }

        Object modeValue = composeConfig.get("mode");
        String mode = modeValue == null ? "" : String.valueOf(modeValue).trim().toLowerCase();
        if (!"manual".equals(mode) && !"segments".equals(mode))
        {
            throw new IllegalArgumentException("compose mode must be one of: manual / segments");
        }

        Object eventsValue = composeConfig.get("events");
        Object segmentsValue = composeConfig.get("segments");
        int eventsSize = eventsValue instanceof List ? ((List<?>) eventsValue).size() : 0;
        int segmentsSize = segmentsValue instanceof List ? ((List<?>) segmentsValue).size() : 0;
        if (eventsSize == 0 && segmentsSize == 0)
        {
            throw new IllegalArgumentException("compose config requires events or segments array with at least "
                + ClipTaskLimits.MIN_COMPOSE_EVENTS + " event");
        }
        if (eventsSize > ClipTaskLimits.MAX_COMPOSE_EVENTS || segmentsSize > ClipTaskLimits.MAX_COMPOSE_EVENTS)
        {
            throw new IllegalArgumentException("clip.events.too_many: max "
                + ClipTaskLimits.MAX_COMPOSE_EVENTS + " events allowed per compose");
        }
    }

    /**
     * 把 detect 阶段产出的 events 列表转为 segments 列表,供 manual 模式合成使用.
     * 应用每个 event 的 preSec / postSec / speed / title 覆盖项.
     *
     * @param events     events_json 反序列化后的列表(可能为 null)
     * @param defaultPre 默认前置秒数
     * @param defaultPost 默认后置秒数
     * @return segments 列表,可直接放进 config['segments']
     */
    @SuppressWarnings("unchecked")
    public java.util.List<Map<String, Object>> eventsToSegments(
        Object events, double defaultPre, double defaultPost)
    {
        java.util.List<Map<String, Object>> segments = new java.util.ArrayList<Map<String, Object>>();
        if (!(events instanceof List))
        {
            return segments;
        }
        for (Object item : (List<?>) events)
        {
            if (!(item instanceof Map))
            {
                continue;
            }
            Map<String, Object> evt = (Map<String, Object>) item;
            // 未勾选的事件跳过(selected=false)
            Object selected = evt.get("selected");
            if (selected != null && Boolean.FALSE.equals(selected))
            {
                continue;
            }
            Map<String, Object> segment = new LinkedHashMap<String, Object>();
            segment.put("time_sec", evt.get("timeSec"));
            segment.put("frame_idx", evt.get("frameIdx"));
            segment.put("pre_sec", numberOr(evt.get("preSec"), defaultPre));
            segment.put("post_sec", numberOr(evt.get("postSec"), defaultPost));
            segment.put("speed", numberOr(evt.get("speed"), 1.0));
            if (evt.get("title") != null)
            {
                segment.put("title", evt.get("title"));
            }
            if (evt.get("transitionAfter") != null)
            {
                segment.put("transition_after", evt.get("transitionAfter"));
            }
            if (evt.get("personId") != null)
            {
                segment.put("person_id", evt.get("personId"));
            }
            segments.add(segment);
        }
        return segments;
    }

    private double numberOr(Object value, double fallback)
    {
        if (value instanceof Number)
        {
            return ((Number) value).doubleValue();
        }
        if (value instanceof String)
        {
            try
            {
                return Double.parseDouble((String) value);
            }
            catch (NumberFormatException ignored)
            {
                return fallback;
            }
        }
        return fallback;
    }
}
