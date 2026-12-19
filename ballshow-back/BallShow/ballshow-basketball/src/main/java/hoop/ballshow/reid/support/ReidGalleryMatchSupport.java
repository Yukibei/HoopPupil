package hoop.ballshow.reid.support;

import hoop.ballshow.basketball.player.domain.BballGallery;

import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.Arrays;
import java.util.HashSet;

/**
 * ReID 算法 imgId 与图库 img_label 匹配支持。
 */
public final class ReidGalleryMatchSupport
{
    private static final String DEFAULT_IMAGE_EXTENSION = ".jpg";
    private static final Set<String> IMAGE_EXTENSIONS = Collections.unmodifiableSet(new HashSet<String>(
            Arrays.asList(".jpg", ".jpeg", ".png", ".webp")));

    private ReidGalleryMatchSupport()
    {
    }

    public static List<String> expandImgLabels(String imgId)
    {
        if (!hasText(imgId))
        {
            return Collections.emptyList();
        }

        LinkedHashSet<String> labels = new LinkedHashSet<String>();
        addLabelVariants(labels, imgId);
        return new ArrayList<String>(labels);
    }

    public static List<String> expandImgLabels(List<String> imgIds)
    {
        if (imgIds == null || imgIds.isEmpty())
        {
            return Collections.emptyList();
        }

        LinkedHashSet<String> labels = new LinkedHashSet<String>();
        for (String imgId : imgIds)
        {
            addLabelVariants(labels, imgId);
        }
        return new ArrayList<String>(labels);
    }

    public static Map<String, BballGallery> buildGalleryMap(List<BballGallery> galleries)
    {
        Map<String, BballGallery> galleryMap = new HashMap<String, BballGallery>();
        if (galleries == null || galleries.isEmpty())
        {
            return galleryMap;
        }

        for (BballGallery gallery : galleries)
        {
            if (gallery == null)
            {
                continue;
            }
            if (gallery.getImgId() != null)
            {
                putGallery(galleryMap, String.valueOf(gallery.getImgId()), gallery);
            }
            for (String label : expandImgLabels(gallery.getImgLabel()))
            {
                putGallery(galleryMap, label, gallery);
            }
        }
        return galleryMap;
    }

    public static BballGallery findGallery(Map<String, BballGallery> galleryMap, String imgId)
    {
        if (galleryMap == null || galleryMap.isEmpty())
        {
            return null;
        }

        for (String label : expandImgLabels(imgId))
        {
            BballGallery gallery = galleryMap.get(toLookupKey(label));
            if (gallery != null)
            {
                return gallery;
            }
        }
        return null;
    }

    public static String resolveImageUrl(BballGallery gallery, String imgId)
    {
        if (gallery != null && hasText(gallery.getImgUrl()))
        {
            return normalizeLegacyGalleryUrl(gallery.getImgUrl().trim());
        }
        if (!hasText(imgId))
        {
            return null;
        }
        return "/reid-gallery/" + resolveGalleryFilename(imgId);
    }

    public static String resolveGalleryFilename(String imgId)
    {
        String fileName = sanitizeFileName(imgId);
        if (!hasText(fileName))
        {
            return "";
        }
        return hasImageExtension(fileName) ? fileName : fileName + DEFAULT_IMAGE_EXTENSION;
    }

    private static String normalizeLegacyGalleryUrl(String imageUrl)
    {
        if (imageUrl.startsWith("/gallery/") || imageUrl.startsWith("gallery/")
                || imageUrl.startsWith("/profile/gallery/"))
        {
            return "/reid-gallery/" + resolveGalleryFilename(imageUrl);
        }
        return imageUrl;
    }

    private static void addLabelVariants(LinkedHashSet<String> labels, String value)
    {
        if (!hasText(value))
        {
            return;
        }

        String trimmed = value.trim();
        String fileName = sanitizeFileName(trimmed);
        addLabel(labels, trimmed);
        addLabel(labels, fileName);
        addLabel(labels, stripImageExtension(fileName));
        addLabel(labels, resolveGalleryFilename(fileName));
    }

    private static void addLabel(LinkedHashSet<String> labels, String label)
    {
        if (!hasText(label))
        {
            return;
        }
        labels.add(label.trim());
        labels.add(label.trim().toLowerCase(Locale.ROOT));
    }

    private static void putGallery(Map<String, BballGallery> galleryMap, String label, BballGallery gallery)
    {
        if (hasText(label))
        {
            galleryMap.putIfAbsent(toLookupKey(label), gallery);
        }
    }

    private static String toLookupKey(String value)
    {
        return value == null ? "" : value.trim().toLowerCase(Locale.ROOT);
    }

    private static String sanitizeFileName(String value)
    {
        if (!hasText(value))
        {
            return "";
        }

        String normalized = value.trim();
        int queryIndex = normalized.indexOf('?');
        if (queryIndex >= 0)
        {
            normalized = normalized.substring(0, queryIndex);
        }
        int hashIndex = normalized.indexOf('#');
        if (hashIndex >= 0)
        {
            normalized = normalized.substring(0, hashIndex);
        }
        normalized = normalized.replace('\\', '/');
        int slashIndex = normalized.lastIndexOf('/');
        return slashIndex >= 0 ? normalized.substring(slashIndex + 1) : normalized;
    }

    private static String stripImageExtension(String value)
    {
        if (!hasText(value))
        {
            return "";
        }
        String normalized = value.trim();
        String lower = normalized.toLowerCase(Locale.ROOT);
        for (String extension : IMAGE_EXTENSIONS)
        {
            if (lower.endsWith(extension))
            {
                return normalized.substring(0, normalized.length() - extension.length());
            }
        }
        return normalized;
    }

    private static boolean hasImageExtension(String value)
    {
        String lower = value.toLowerCase(Locale.ROOT);
        for (String extension : IMAGE_EXTENSIONS)
        {
            if (lower.endsWith(extension))
            {
                return true;
            }
        }
        return false;
    }

    private static boolean hasText(String value)
    {
        return value != null && value.trim().length() > 0;
    }
}
