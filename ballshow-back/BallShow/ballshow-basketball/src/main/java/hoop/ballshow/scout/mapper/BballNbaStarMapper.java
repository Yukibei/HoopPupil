package hoop.ballshow.scout.mapper;

import java.util.List;
import hoop.ballshow.scout.domain.BballNbaStar;

/**
 * NBA球星模板Mapper接口
 *
 * @author ballshow
 * @date 2026-03-15
 */
public interface BballNbaStarMapper
{
    /**
     * 查询NBA球星列表
     *
     * @param bballNbaStar 查询条件
     * @return NBA球星集合
     */
    public List<BballNbaStar> selectList(BballNbaStar bballNbaStar);

    /**
     * 查询NBA球星详情
     *
     * @param starId 球星ID
     * @return NBA球星
     */
    public BballNbaStar selectById(Long starId);

    /**
     * 根据位置查询球星列表
     *
     * @param position 位置（PG/SG/SF/PF/C）
     * @return NBA球星集合
     */
    public List<BballNbaStar> selectByPosition(String position);
}
