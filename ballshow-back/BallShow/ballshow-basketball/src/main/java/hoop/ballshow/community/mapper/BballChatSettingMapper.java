package hoop.ballshow.community.mapper;

import org.apache.ibatis.annotations.Param;
import hoop.ballshow.community.domain.BballChatSetting;

/**
 * 聊天设置 Mapper
 *
 * @author yuki
 * @date 2026-03-15
 */
public interface BballChatSettingMapper
{
    /** 查询某对会话设置 */
    public BballChatSetting selectSetting(@Param("userId") Long userId, @Param("targetId") Long targetId);

    /** 新增设置 */
    public int insertSetting(BballChatSetting setting);

    /** 更新免打扰 */
    public int updateMuted(@Param("userId") Long userId, @Param("targetId") Long targetId, @Param("isMuted") Integer isMuted);

    /** 更新置顶 */
    public int updatePinned(@Param("userId") Long userId, @Param("targetId") Long targetId,
                            @Param("isPinned") Integer isPinned, @Param("pinTime") java.util.Date pinTime);
}
