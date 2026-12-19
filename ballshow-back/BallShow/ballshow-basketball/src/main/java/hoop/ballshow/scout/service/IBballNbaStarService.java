package hoop.ballshow.scout.service;

import hoop.ballshow.scout.domain.BballNbaStar;

import java.util.List;

/**
 * NBA球星Service接口
 *
 * @author ballshow
 * @date 2026-03-15
 */
public interface IBballNbaStarService
{
    /**
     * 查询球星列表（支持按位置、姓名、球队筛选）
     */
    List<BballNbaStar> listStars(BballNbaStar query);

    /**
     * 查询球星详情
     */
    BballNbaStar getStarById(Long starId);

    /**
     * 按位置查询球星
     */
    List<BballNbaStar> listByPosition(String position);
}
