package hoop.ballshow.ai.client.tools;

import com.alibaba.fastjson2.annotation.JSONField;
import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

public class LlmToolSpec
{
    public String type = "function";
    public Function function = new Function();

    public LlmToolSpec(String name, String description, Schema parameters)
    {
        function.name = name;
        function.description = description;
        function.parameters = parameters;
    }

    public static class Function
    {
        public String name;
        public String description;
        public Schema parameters;
    }

    public static class Schema
    {
        public String type;
        public String description;
        public Map<String, Schema> properties;
        public List<String> required;
        public Boolean additionalProperties;
        @JSONField(name = "enum")
        public List<String> enumValues;

        public static Schema object(String... required)
        {
            Schema schema = value("object", null);
            schema.properties = new LinkedHashMap<>();
            schema.required = Arrays.asList(required);
            schema.additionalProperties = false;
            return schema;
        }

        public static Schema value(String type, String description)
        {
            Schema schema = new Schema();
            schema.type = type;
            schema.description = description;
            return schema;
        }

        public Schema property(String name, String type, String description)
        {
            properties.put(name, value(type, description));
            return this;
        }
    }
}
