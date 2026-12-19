package hoop.ballshow.reid.support;

import hoop.ballshow.basketball.player.domain.BballGallery;
import org.junit.jupiter.api.Test;

import java.util.Collections;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertTrue;

class ReidGalleryMatchSupportTest
{
    @Test
    void expandImgLabels_shouldMatchWithOrWithoutImageExtension()
    {
        List<String> labels = ReidGalleryMatchSupport.expandImgLabels("0002_c1s1_000007_00.jpg");

        assertTrue(labels.contains("0002_c1s1_000007_00.jpg"));
        assertTrue(labels.contains("0002_c1s1_000007_00"));
    }

    @Test
    void findGallery_shouldResolveAlgorithmImgIdWhenGalleryLabelDropsExtension()
    {
        BballGallery gallery = new BballGallery();
        gallery.setImgId(7L);
        gallery.setImgLabel("0002_c1s1_000007_00");
        gallery.setImgUrl("/reid-gallery/0002_c1s1_000007_00.jpg");

        Map<String, BballGallery> galleryMap = ReidGalleryMatchSupport.buildGalleryMap(
                Collections.singletonList(gallery));

        assertSame(gallery, ReidGalleryMatchSupport.findGallery(galleryMap, "0002_c1s1_000007_00.jpg"));
        assertEquals(
                "/reid-gallery/0002_c1s1_000007_00.jpg",
                ReidGalleryMatchSupport.resolveImageUrl(gallery, "0002_c1s1_000007_00.jpg"));
    }

    @Test
    void resolveImageUrl_shouldNormalizeLegacyGalleryPathToReidGallery()
    {
        BballGallery gallery = new BballGallery();
        gallery.setImgLabel("0002_c1s1_000007_00");
        gallery.setImgUrl("/gallery/0002_c1s1_000007_00.jpg");

        assertEquals(
                "/reid-gallery/0002_c1s1_000007_00.jpg",
                ReidGalleryMatchSupport.resolveImageUrl(gallery, "0002_c1s1_000007_00.jpg"));
    }

    @Test
    void resolveImageUrl_shouldAppendDefaultExtensionForGalleryFallback()
    {
        assertEquals(
                "/reid-gallery/0002_c1s1_000007_00.jpg",
                ReidGalleryMatchSupport.resolveImageUrl(null, "0002_c1s1_000007_00"));
    }
}
