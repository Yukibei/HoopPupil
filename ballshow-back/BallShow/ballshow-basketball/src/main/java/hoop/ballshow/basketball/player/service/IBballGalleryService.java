package hoop.ballshow.basketball.player.service;

import java.util.List;
import hoop.ballshow.basketball.player.domain.BballGallery;

/**
 * Gallery图片库管理Service接口
 *
 * @author yuki
 * @date 2026-03-03
 */
public interface IBballGalleryService
{
    /**
     * 查询Gallery图片库管理
     *
     * @param imgId Gallery图片库管理主键
     * @return Gallery图片库管理
     */
    public BballGallery selectBballGalleryByImgId(Long imgId);

    /**
     * 查询Gallery图片库管理列表
     *
     * @param bballGallery Gallery图片库管理
     * @return Gallery图片库管理集合
     */
    public List<BballGallery> selectBballGalleryList(BballGallery bballGallery);

    /**
     * 新增Gallery图片库管理
     *
     * @param bballGallery Gallery图片库管理
     * @return 结果
     */
    public int insertBballGallery(BballGallery bballGallery);

    /**
     * 修改Gallery图片库管理
     *
     * @param bballGallery Gallery图片库管理
     * @return 结果
     */
    public int updateBballGallery(BballGallery bballGallery);

    /**
     * 批量删除Gallery图片库管理
     *
     * @param imgIds 需要删除的Gallery图片库管理主键集合
     * @return 结果
     */
    public int deleteBballGalleryByImgIds(Long[] imgIds);

    /**
     * 删除Gallery图片库管理信息
     *
     * @param imgId Gallery图片库管理主键
     * @return 结果
     */
    public int deleteBballGalleryByImgId(Long imgId);
}
