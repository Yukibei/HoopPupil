package hoop.ballshow.basketball.player.mapper;

import java.util.List;
import hoop.ballshow.basketball.player.domain.BballGallery;

/**
 * Gallery图片库管理Mapper接口
 *
 * @author yuki
 * @date 2026-03-03
 */
public interface BballGalleryMapper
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
     * 删除Gallery图片库管理
     *
     * @param imgId Gallery图片库管理主键
     * @return 结果
     */
    public int deleteBballGalleryByImgId(Long imgId);

    /**
     * 批量删除Gallery图片库管理
     *
     * @param imgIds 需要删除的数据主键集合
     * @return 结果
     */
    public int deleteBballGalleryByImgIds(Long[] imgIds);

    /**
     * 根据算法侧图片ID批量查询Gallery
     *
     * @param imgLabels 算法侧图片ID列表
     * @return Gallery集合
     */
    public List<BballGallery> selectBballGalleryByImgLabels(List<String> imgLabels);

    /**
     * 统计图库总量(大屏用)
     */
    public int countAll();
}
