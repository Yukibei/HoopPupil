package hoop.ballshow.market.mapper;

import org.junit.jupiter.api.Test;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;

import static org.junit.jupiter.api.Assertions.assertFalse;

class BballShoeMapperXmlCompatibilityTest
{
    @Test
    void mapperXml_shouldNotRequireStockColumnBeforeSchemaMigration() throws IOException
    {
        String content = readMapperXml();

        assertFalse(content.contains("column=\"stock\""));
        assertFalse(content.contains(" view_count, stock,"));
        assertFalse(content.contains("stock = #{stock},"));
    }

    private String readMapperXml() throws IOException
    {
        try (InputStream inputStream = getClass().getClassLoader()
            .getResourceAsStream("mapper/market/BballShoeMapper.xml"))
        {
            if (inputStream == null)
            {
                throw new IOException("mapper/market/BballShoeMapper.xml not found");
            }
            ByteArrayOutputStream outputStream = new ByteArrayOutputStream();
            byte[] buffer = new byte[1024];
            int length;
            while ((length = inputStream.read(buffer)) != -1)
            {
                outputStream.write(buffer, 0, length);
            }
            return new String(outputStream.toByteArray(), StandardCharsets.UTF_8);
        }
    }
}
