package hoop.ballshow.basketball.player.service.impl;

import java.util.List;
import hoop.ballshow.common.utils.DateUtils;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import hoop.ballshow.basketball.player.mapper.BballGalleryMapper;
import hoop.ballshow.basketball.player.domain.BballGallery;
import hoop.ballshow.basketball.player.service.IBballGalleryService;

/**
 * Gallery图片库管理Service业务层处理
 *
 * @author yuki
 * @date 2026-03-03
 */
@Service
public class BballGalleryServiceImpl implements IBballGalleryService
{
    @Autowired
    private BballGalleryMapper bballGalleryMapper;

    /**
     * 查询Gallery图片库管理
     *
     * @param imgId Gallery图片库管理主键
     * @return Gallery图片库管理
     */
    @Override
    public BballGallery selectBballGalleryByImgId(Long imgId)
    {
        return bballGalleryMapper.selectBballGalleryByImgId(imgId);
    }

    /**
     * 查询Gallery图片库管理列表
     *
     * @param bballGallery Gallery图片库管理
     * @return Gallery图片库管理
     */
    @Override
    public List<BballGallery> selectBballGalleryList(BballGallery bballGallery)
    {
        return bballGalleryMapper.selectBballGalleryList(bballGallery);
    }

    /**
     * 新增Gallery图片库管理
     *
     * @param bballGallery Gallery图片库管理
     * @return 结果
     */
    @Override
    public int insertBballGallery(BballGallery bballGallery)
    {
        bballGallery.setCreateTime(DateUtils.getNowDate());
        return bballGalleryMapper.insertBballGallery(bballGallery);
    }

    /**
     * 修改Gallery图片库管理
     *
     * @param bballGallery Gallery图片库管理
     * @return 结果
     */
    @Override
    public int updateBballGallery(BballGallery bballGallery)
    {
        bballGallery.setUpdateTime(DateUtils.getNowDate());
        return bballGalleryMapper.updateBballGallery(bballGallery);
    }

    /**
     * 批量删除Gallery图片库管理
     *
     * @param imgIds 需要删除的Gallery图片库管理主键
     * @return 结果
     */
    @Override
    public int deleteBballGalleryByImgIds(Long[] imgIds)
    {
        return bballGalleryMapper.deleteBballGalleryByImgIds(imgIds);
    }

    /**
     * 删除Gallery图片库管理信息
     *
     * @param imgId Gallery图片库管理主键
     * @return 结果
     */
    @Override
    public int deleteBballGalleryByImgId(Long imgId)
    {
        return bballGalleryMapper.deleteBballGalleryByImgId(imgId);
    }
}
