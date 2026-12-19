package hoop.ballshow.pose.client;

import hoop.ballshow.pose.client.manifest.PosePosterManifestResolver;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.io.IOException;
import java.lang.reflect.Field;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;

import static org.junit.jupiter.api.Assertions.assertEquals;

class PosePosterManifestResolverTest
{
    @TempDir
    Path tempDir;

    @Test
    void resolveTemplateImage_shouldPreferEnabledExactActionWithLowestPriority() throws Exception
    {
        PosePosterManifestResolver resolver = createResolver(
            "star_name_en,star_slug,action_type,file_name,relative_path,source_url,copyright_note,priority,enabled\n"
                + "Stephen Curry,stephen-curry,shoot,stephen-curry__shoot__02.jpg,posters/stephen-curry/shoot/stephen-curry__shoot__02.jpg,,unknown,2,1\n"
                + "Stephen Curry,stephen-curry,shoot,stephen-curry__shoot__01.jpg,posters/stephen-curry/shoot/stephen-curry__shoot__01.jpg,,unknown,1,1\n"
                + "Stephen Curry,stephen-curry,pass,stephen-curry__pass__01.jpg,posters/stephen-curry/pass/stephen-curry__pass__01.jpg,,unknown,1,1\n"
        );

        String resolved = resolver.resolveTemplateImage("", "Stephen Curry", "shoot");

        assertEquals(
            "/nba球星海报库/posters/stephen-curry/shoot/stephen-curry__shoot__01.jpg",
            resolved
        );
    }

    @Test
    void resolveTemplateImage_shouldNormalizeStarNameAndFallbackToAnyEnabledAction() throws Exception
    {
        PosePosterManifestResolver resolver = createResolver(
            "star_name_en,star_slug,action_type,file_name,relative_path,source_url,copyright_note,priority,enabled\n"
                + "De'Aaron Fox,deaaron-fox,shoot,deaaron-fox__shoot__01.jpg,posters/deaaron-fox/shoot/deaaron-fox__shoot__01.jpg,,unknown,1,0\n"
                + "De'Aaron Fox,deaaron-fox,dribble,deaaron-fox__dribble__01.jpg,posters/deaaron-fox/dribble/deaaron-fox__dribble__01.jpg,,unknown,2,1\n"
        );

        String resolved = resolver.resolveTemplateImage("", "De'Aaron Fox", "shoot");

        assertEquals(
            "/nba球星海报库/posters/deaaron-fox/dribble/deaaron-fox__dribble__01.jpg",
            resolved
        );
    }

    @Test
    void resolveTemplateImage_shouldFallbackToDisabledExactActionWhenNoEnabledPosterExists() throws Exception
    {
        PosePosterManifestResolver resolver = createResolver(
            "star_name_en,star_slug,action_type,file_name,relative_path,source_url,copyright_note,priority,enabled\n"
                + "Klay Thompson,klay-thompson,pass,klay-thompson__pass__02.jpg,posters/klay-thompson/pass/klay-thompson__pass__02.jpg,,unknown,2,0\n"
                + "Klay Thompson,klay-thompson,pass,klay-thompson__pass__01.jpg,posters/klay-thompson/pass/klay-thompson__pass__01.jpg,,unknown,1,0\n"
        );

        String resolved = resolver.resolveTemplateImage("", "Klay Thompson", "pass");

        assertEquals(
            "/nba球星海报库/posters/klay-thompson/pass/klay-thompson__pass__01.jpg",
            resolved
        );
    }

    private PosePosterManifestResolver createResolver(String csvContent) throws Exception
    {
        Path manifest = writeManifest(csvContent);
        PosePosterManifestResolver resolver = new PosePosterManifestResolver();
        setField(resolver, "posePosterManifestPath", manifest.toString());
        setField(resolver, "posePosterBaseUrl", "/nba球星海报库");
        return resolver;
    }

    private Path writeManifest(String csvContent) throws IOException
    {
        Path manifest = tempDir.resolve("poster_manifest.csv");
        Files.write(manifest, csvContent.getBytes(StandardCharsets.UTF_8));
        return manifest;
    }

    private void setField(Object target, String fieldName, Object value) throws Exception
    {
        Field field = target.getClass().getDeclaredField(fieldName);
        field.setAccessible(true);
        field.set(target, value);
    }
}
