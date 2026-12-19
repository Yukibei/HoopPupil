package hoop.ballshow.ai.clip.support;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class ClipTaskConfigSupportTest
{
    private final ClipTaskConfigSupport support = new ClipTaskConfigSupport(new ObjectMapper());

    @Test
    void mergeConfig_shouldKeepExistingValuesAndOverrideFlags()
    {
        Map<String, Object> overrides = new HashMap<String, Object>();
        overrides.put("skip_detect", Boolean.TRUE);

        String mergedJson = support.mergeConfig("{\"clip_count\":5,\"mode\":\"auto\"}", overrides);
        Map<String, Object> merged = support.readConfig(mergedJson);

        assertEquals(5, ((Number) merged.get("clip_count")).intValue());
        assertEquals("auto", merged.get("mode"));
        assertTrue((Boolean) merged.get("skip_detect"));
    }

    @Test
    void mergeConfig_shouldHandleBlankConfig()
    {
        Map<String, Object> overrides = new HashMap<String, Object>();
        overrides.put("detect_only", Boolean.TRUE);

        String mergedJson = support.mergeConfig(null, overrides);
        Map<String, Object> merged = support.readConfig(mergedJson);

        assertTrue((Boolean) merged.get("detect_only"));
        assertEquals(1, merged.size());
    }

    @Test
    void validateComposeConfig_shouldRejectMissingMode()
    {
        Map<String, Object> bad = new HashMap<String, Object>();
        bad.put("events", new ArrayList<Object>());
        assertThrows(IllegalArgumentException.class, () -> support.validateComposeConfig(bad));
    }

    @Test
    void validateComposeConfig_shouldRejectInvalidMode()
    {
        Map<String, Object> bad = new HashMap<String, Object>();
        bad.put("mode", "auto");  // 工作室不接受 auto
        bad.put("events", new ArrayList<Object>());
        assertThrows(IllegalArgumentException.class, () -> support.validateComposeConfig(bad));
    }

    @Test
    void validateComposeConfig_shouldRejectEmptyEventsForManualMode()
    {
        Map<String, Object> bad = new HashMap<String, Object>();
        bad.put("mode", "manual");
        bad.put("events", new ArrayList<Object>());
        assertThrows(IllegalArgumentException.class, () -> support.validateComposeConfig(bad));
    }

    @Test
    void validateComposeConfig_shouldRejectTooManyEvents()
    {
        Map<String, Object> bad = new HashMap<String, Object>();
        bad.put("mode", "manual");
        List<Map<String, Object>> events = new ArrayList<Map<String, Object>>();
        for (int i = 0; i < ClipTaskLimits.MAX_COMPOSE_EVENTS + 1; i++)
        {
            Map<String, Object> evt = new HashMap<String, Object>();
            evt.put("timeSec", i * 10.0);
            events.add(evt);
        }
        bad.put("events", events);
        IllegalArgumentException err = assertThrows(IllegalArgumentException.class,
            () -> support.validateComposeConfig(bad));
        assertTrue(err.getMessage().contains("clip.events.too_many"));
    }

    @Test
    void validateComposeConfig_shouldAcceptValidManualConfig()
    {
        Map<String, Object> ok = new HashMap<String, Object>();
        ok.put("mode", "manual");
        Map<String, Object> evt = new HashMap<String, Object>();
        evt.put("timeSec", 12.5);
        ok.put("events", new ArrayList<Map<String, Object>>(Arrays.asList(evt)));
        support.validateComposeConfig(ok);  // 不抛异常即通过
    }

    @Test
    void validateComposeConfig_shouldAcceptTemplateModeWithoutEvents()
    {
        Map<String, Object> ok = new HashMap<String, Object>();
        ok.put("mode", "template");
        ok.put("template", "mixtape");
        support.validateComposeConfig(ok);  // template 模式不要求 events
    }

    @Test
    void eventsToSegments_shouldSkipUnselectedEvents()
    {
        Map<String, Object> selected = new LinkedHashMap<String, Object>();
        selected.put("timeSec", 10.0);
        selected.put("selected", Boolean.TRUE);

        Map<String, Object> skipped = new LinkedHashMap<String, Object>();
        skipped.put("timeSec", 20.0);
        skipped.put("selected", Boolean.FALSE);

        List<Map<String, Object>> events = Arrays.asList(selected, skipped);
        List<Map<String, Object>> segments = support.eventsToSegments(events, 2.0, 1.5);

        assertEquals(1, segments.size());
        assertEquals(10.0, ((Number) segments.get(0).get("time_sec")).doubleValue());
    }

    @Test
    void eventsToSegments_shouldApplyOverridesAndDefaults()
    {
        Map<String, Object> evt = new LinkedHashMap<String, Object>();
        evt.put("timeSec", 30.0);
        evt.put("preSec", 3.0);
        evt.put("speed", 0.5);
        evt.put("title", "韦德式压哨");

        List<Map<String, Object>> segments = support.eventsToSegments(Arrays.asList(evt), 2.0, 1.5);
        Map<String, Object> seg = segments.get(0);

        assertEquals(3.0, ((Number) seg.get("pre_sec")).doubleValue());  // override
        assertEquals(1.5, ((Number) seg.get("post_sec")).doubleValue()); // default fallback
        assertEquals(0.5, ((Number) seg.get("speed")).doubleValue());
        assertEquals("韦德式压哨", seg.get("title"));
    }
}
