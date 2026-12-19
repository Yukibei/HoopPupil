package hoop.ballshow.basketball.venue.service;

import java.util.List;
import hoop.ballshow.basketball.venue.domain.BballCourt;

/**
 * 篮球场信息Service接口
 *
 * @author ballshow
 * @date 2026-03-10
 */
public interface IBballCourtService
{
    /**
     * 查询篮球场
     */
    public BballCourt selectBballCourtByCourtId(Long courtId);

    /**
     * 查询篮球场列表
     */
    public List<BballCourt> selectBballCourtList(BballCourt bballCourt);

    /**
     * 新增篮球场
     */
    public int insertBballCourt(BballCourt bballCourt);

    /**
     * 修改篮球场
     */
    public int updateBballCourt(BballCourt bballCourt);

    /**
     * 批量删除篮球场(逻辑删除)
     */
    public int deleteBballCourtByCourtIds(Long[] courtIds);
}
