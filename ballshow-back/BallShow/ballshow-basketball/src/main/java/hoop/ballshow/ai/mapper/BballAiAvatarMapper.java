package hoop.ballshow.ai.mapper;

import java.util.List;
import hoop.ballshow.ai.domain.BballAiAvatar;

/**
 * AI头像任务Mapper接口
 *
 * @author ballshow
 * @date 2026-03-10
 */
public interface BballAiAvatarMapper
{
    /**
     * 查询AI头像任务
     */
    public BballAiAvatar selectBballAiAvatarByAvatarId(Long avatarId);

    /**
     * 查询AI头像任务列表
     */
    public List<BballAiAvatar> selectBballAiAvatarList(BballAiAvatar bballAiAvatar);

    /**
     * 新增AI头像任务
     */
    public int insertBballAiAvatar(BballAiAvatar bballAiAvatar);

    /**
     * 修改AI头像任务
     */
    public int updateBballAiAvatar(BballAiAvatar bballAiAvatar);

    /**
     * 批量逻辑删除AI头像任务
     */
    public int deleteBballAiAvatarByAvatarIds(Long[] avatarIds);
}
