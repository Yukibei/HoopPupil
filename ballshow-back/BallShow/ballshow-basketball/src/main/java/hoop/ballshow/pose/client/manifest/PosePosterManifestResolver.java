package hoop.ballshow.pose.client.manifest;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Component
public class PosePosterManifestResolver
{
    private static final Logger log = LoggerFactory.getLogger(PosePosterManifestResolver.class);
    private static final String DEFAULT_POSTER_BASE_URL = "/nba球星海报库";
    private static final String POSTER_LIBRARY_DIR = "nba球星海报库";
    private static final String POSTER_MANIFEST_FILE = "poster_manifest.csv";

    @Value("${pose.poster.manifest-path:}")
    private String posePosterManifestPath;

    @Value("${pose.poster.base-url:/nba球星海报库}")
    private String posePosterBaseUrl;

    private final Object posterManifestLock = new Object();
    private final Map<String, PosterCandidate> enabledPosterByStarAction = new ConcurrentHashMap<>();
    private final Map<String, PosterCandidate> enabledPosterByStar = new ConcurrentHashMap<>();
    private final Map<String, PosterCandidate> fallbackPosterByStarAction = new ConcurrentHashMap<>();
    private final Map<String, PosterCandidate> fallbackPosterByStar = new ConcurrentHashMap<>();
    private volatile Path resolvedPosterManifest;
    private volatile long posterManifestLastModified = Long.MIN_VALUE;

    public String resolveTemplateImage(String templateImg, String starName, String actionType)
    {
        if (StringUtils.hasText(templateImg))
        {
            return templateImg.trim();
        }
        if (!StringUtils.hasText(starName))
        {
            return "";
        }

        ensurePosterManifestLoaded();
        if (enabledPosterByStarAction.isEmpty()
            && enabledPosterByStar.isEmpty()
            && fallbackPosterByStarAction.isEmpty()
            && fallbackPosterByStar.isEmpty())
        {
            return "";
        }

        String starKey = normalizeStarKey(starName);
        String actionKey = normalizeActionType(actionType);

        PosterCandidate exactEnabled = findPoster(enabledPosterByStarAction, starKey, actionKey);
        if (exactEnabled != null)
        {
            return exactEnabled.url;
        }

        PosterCandidate anyEnabled = enabledPosterByStar.get(starKey);
        if (anyEnabled != null)
        {
            return anyEnabled.url;
        }

        PosterCandidate exactFallback = findPoster(fallbackPosterByStarAction, starKey, actionKey);
        if (exactFallback != null)
        {
            return exactFallback.url;
        }

        PosterCandidate anyFallback = fallbackPosterByStar.get(starKey);
        return anyFallback != null ? anyFallback.url : "";
    }

    private void ensurePosterManifestLoaded()
    {
        Path manifestPath = locatePosterManifestPath();
        if (manifestPath == null)
        {
            return;
        }

        long modified;
        try
        {
            modified = Files.getLastModifiedTime(manifestPath).toMillis();
        }
        catch (IOException e)
        {
            return;
        }

        if (manifestPath.equals(resolvedPosterManifest) && modified == posterManifestLastModified)
        {
            return;
        }

        synchronized (posterManifestLock)
        {
            if (manifestPath.equals(resolvedPosterManifest) && modified == posterManifestLastModified)
            {
                return;
            }
            loadPosterManifest(manifestPath, modified);
        }
    }

    private Path locatePosterManifestPath()
    {
        if (StringUtils.hasText(posePosterManifestPath))
        {
            Path configured = Paths.get(posePosterManifestPath.trim()).toAbsolutePath().normalize();
            if (Files.exists(configured))
            {
                return configured;
            }
            return null;
        }

        Path base = Paths.get(System.getProperty("user.dir", ".")).toAbsolutePath().normalize();
        List<Path> candidates = new ArrayList<>();
        Collections.addAll(candidates,
            base.resolve(Paths.get("public", POSTER_LIBRARY_DIR, POSTER_MANIFEST_FILE)).normalize(),
            base.resolve(Paths.get("..", "public", POSTER_LIBRARY_DIR, POSTER_MANIFEST_FILE)).normalize(),
            base.resolve(Paths.get("..", "ballshow-front", "BallShow", "public", POSTER_LIBRARY_DIR, POSTER_MANIFEST_FILE)).normalize(),
            base.resolve(Paths.get("..", "..", "ballshow-front", "BallShow", "public", POSTER_LIBRARY_DIR, POSTER_MANIFEST_FILE)).normalize(),
            base.resolve(Paths.get("..", "..", "..", "ballshow-front", "BallShow", "public", POSTER_LIBRARY_DIR, POSTER_MANIFEST_FILE)).normalize()
        );

        for (Path path : candidates)
        {
            if (Files.exists(path))
            {
                return path;
            }
        }
        return null;
    }

    private void loadPosterManifest(Path manifestPath, long modified)
    {
        Map<String, PosterCandidate> nextEnabledByAction = new HashMap<>();
        Map<String, PosterCandidate> nextEnabledByStar = new HashMap<>();
        Map<String, PosterCandidate> nextFallbackByAction = new HashMap<>();
        Map<String, PosterCandidate> nextFallbackByStar = new HashMap<>();
        try
        {
            List<String> lines = Files.readAllLines(manifestPath, StandardCharsets.UTF_8);
            if (lines.isEmpty())
            {
                enabledPosterByStarAction.clear();
                enabledPosterByStar.clear();
                fallbackPosterByStarAction.clear();
                fallbackPosterByStar.clear();
                resolvedPosterManifest = manifestPath;
                posterManifestLastModified = modified;
                return;
            }

            List<String> headers = PosePosterManifestCsvSupport.splitLine(lines.get(0));
            int starSlugIdx = headers.indexOf("star_slug");
            int starNameIdx = headers.indexOf("star_name_en");
            int actionIdx = headers.indexOf("action_type");
            int relativePathIdx = headers.indexOf("relative_path");
            int fileNameIdx = headers.indexOf("file_name");
            int priorityIdx = headers.indexOf("priority");
            int enabledIdx = headers.indexOf("enabled");

            for (int i = 1; i < lines.size(); i++)
            {
                String line = lines.get(i);
                if (!StringUtils.hasText(line))
                {
                    continue;
                }

                List<String> cols = PosePosterManifestCsvSupport.splitLine(line);
                String starSlug = PosePosterManifestCsvSupport.getCell(cols, starSlugIdx);
                if (!StringUtils.hasText(starSlug))
                {
                    starSlug = normalizeStarKey(PosePosterManifestCsvSupport.getCell(cols, starNameIdx));
                }
                else
                {
                    starSlug = normalizeStarKey(starSlug);
                }

                String actionType = normalizeActionType(PosePosterManifestCsvSupport.getCell(cols, actionIdx));
                String relativePath = PosePosterManifestCsvSupport.getCell(cols, relativePathIdx);
                if (!StringUtils.hasText(relativePath))
                {
                    String fileName = PosePosterManifestCsvSupport.getCell(cols, fileNameIdx);
                    if (StringUtils.hasText(starSlug) && StringUtils.hasText(actionType) && StringUtils.hasText(fileName))
                    {
                        relativePath = "posters/" + starSlug + "/" + actionType + "/" + fileName;
                    }
                }
                if (!StringUtils.hasText(starSlug) || !StringUtils.hasText(relativePath))
                {
                    continue;
                }

                String posterUrl = toPublicPosterUrl(relativePath);
                if (!StringUtils.hasText(posterUrl))
                {
                    continue;
                }

                PosterCandidate candidate = new PosterCandidate(
                    posterUrl,
                    PosePosterManifestCsvSupport.parsePriority(PosePosterManifestCsvSupport.getCell(cols, priorityIdx))
                );
                rememberPoster(nextFallbackByStar, starSlug, candidate);
                if (StringUtils.hasText(actionType))
                {
                    rememberPoster(nextFallbackByAction, buildPosterKey(starSlug, actionType), candidate);
                }
                if (PosePosterManifestCsvSupport.isEnabled(PosePosterManifestCsvSupport.getCell(cols, enabledIdx)))
                {
                    rememberPoster(nextEnabledByStar, starSlug, candidate);
                    if (StringUtils.hasText(actionType))
                    {
                        rememberPoster(nextEnabledByAction, buildPosterKey(starSlug, actionType), candidate);
                    }
                }
            }

            enabledPosterByStarAction.clear();
            enabledPosterByStarAction.putAll(nextEnabledByAction);
            enabledPosterByStar.clear();
            enabledPosterByStar.putAll(nextEnabledByStar);
            fallbackPosterByStarAction.clear();
            fallbackPosterByStarAction.putAll(nextFallbackByAction);
            fallbackPosterByStar.clear();
            fallbackPosterByStar.putAll(nextFallbackByStar);
            resolvedPosterManifest = manifestPath;
            posterManifestLastModified = modified;
            log.info("姿态海报清单已加载: {}, enabledStars={}, enabledStarActions={}, fallbackStars={}, fallbackStarActions={}",
                manifestPath,
                enabledPosterByStar.size(),
                enabledPosterByStarAction.size(),
                fallbackPosterByStar.size(),
                fallbackPosterByStarAction.size());
        }
        catch (Exception e)
        {
            log.warn("加载姿态海报清单失败: {}, {}", manifestPath, e.getMessage());
        }
    }

    private String normalizeStarKey(String starName)
    {
        return String.valueOf(starName == null ? "" : starName)
            .trim()
            .toLowerCase(Locale.ROOT)
            .replace("'", "")
            .replace(".", "")
            .replaceAll("[^a-z0-9\\s-]", " ")
            .replaceAll("\\s+", "-")
            .replaceAll("-{2,}", "-")
            .replaceAll("^-+|-+$", "");
    }

    private String normalizeActionType(String actionType)
    {
        return String.valueOf(actionType == null ? "" : actionType)
            .trim()
            .toLowerCase(Locale.ROOT);
    }

    private String toPublicPosterUrl(String relativePath)
    {
        if (!StringUtils.hasText(relativePath))
        {
            return "";
        }

        String rel = relativePath.trim().replace("\\", "/");
        if (rel.startsWith("/"))
        {
            rel = rel.substring(1);
        }
        if (rel.startsWith(POSTER_LIBRARY_DIR + "/"))
        {
            return "/" + rel;
        }

        String base = StringUtils.hasText(posePosterBaseUrl) ? posePosterBaseUrl.trim() : DEFAULT_POSTER_BASE_URL;
        if (!base.startsWith("/"))
        {
            base = "/" + base;
        }
        if (base.endsWith("/"))
        {
            base = base.substring(0, base.length() - 1);
        }

        if (rel.startsWith("posters/"))
        {
            return base + "/" + rel;
        }
        return base + "/posters/" + rel;
    }

    private PosterCandidate findPoster(Map<String, PosterCandidate> posters, String starKey, String actionKey)
    {
        if (!StringUtils.hasText(starKey) || !StringUtils.hasText(actionKey))
        {
            return null;
        }
        return posters.get(buildPosterKey(starKey, actionKey));
    }

    private String buildPosterKey(String starKey, String actionKey)
    {
        return starKey + "|" + actionKey;
    }

    private void rememberPoster(Map<String, PosterCandidate> target, String key, PosterCandidate candidate)
    {
        if (!StringUtils.hasText(key) || candidate == null)
        {
            return;
        }
        PosterCandidate current = target.get(key);
        if (current == null || candidate.priority < current.priority)
        {
            target.put(key, candidate);
        }
    }

    private static class PosterCandidate
    {
        private final String url;
        private final int priority;

        private PosterCandidate(String url, int priority)
        {
            this.url = url;
            this.priority = priority;
        }
    }
}
