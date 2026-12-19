package hoop.ballshow.basketball.player.service;

import java.util.List;
import hoop.ballshow.basketball.player.domain.BballUserProfile;

/**
 * 用户画像Service接口
 *
 * @author yuki
 * @date 2026-03-03
 */
public interface IBballUserProfileService
{
    public BballUserProfile selectBballUserProfileByProfileId(Long profileId);

    /**
     * 获取或创建用户画像（若不存在则自动创建空记录）
     */
    public BballUserProfile getOrCreateProfile(Long userId);

    public List<BballUserProfile> selectBballUserProfileList(BballUserProfile bballUserProfile);

    public int insertBballUserProfile(BballUserProfile bballUserProfile);

    public int updateBballUserProfile(BballUserProfile bballUserProfile);

    /**
     * 增加检索次数
     */
    public int incrementTotalSearches(Long userId);

    public int deleteBballUserProfileByProfileIds(Long[] profileIds);

    public int deleteBballUserProfileByProfileId(Long profileId);
}
