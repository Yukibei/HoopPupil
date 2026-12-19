package hoop.ballshow.basketball.player.service.impl;

import java.util.List;
import hoop.ballshow.common.utils.DateUtils;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import hoop.ballshow.basketball.player.mapper.BballUserProfileMapper;
import hoop.ballshow.basketball.player.domain.BballUserProfile;
import hoop.ballshow.basketball.player.service.IBballUserProfileService;

/**
 * 用户画像Service业务层处理
 *
 * @author yuki
 * @date 2026-03-03
 */
@Service
public class BballUserProfileServiceImpl implements IBballUserProfileService
{
    @Autowired
    private BballUserProfileMapper bballUserProfileMapper;

    @Override
    public BballUserProfile selectBballUserProfileByProfileId(Long profileId)
    {
        return bballUserProfileMapper.selectBballUserProfileByProfileId(profileId);
    }

    @Override
    public BballUserProfile getOrCreateProfile(Long userId)
    {
        BballUserProfile profile = bballUserProfileMapper.selectBballUserProfileByUserId(userId);
        if (profile == null)
        {
            profile = new BballUserProfile();
            profile.setUserId(userId);
            profile.setCreateTime(DateUtils.getNowDate());
            bballUserProfileMapper.insertBballUserProfile(profile);
        }
        return profile;
    }

    @Override
    public List<BballUserProfile> selectBballUserProfileList(BballUserProfile bballUserProfile)
    {
        return bballUserProfileMapper.selectBballUserProfileList(bballUserProfile);
    }

    @Override
    public int insertBballUserProfile(BballUserProfile bballUserProfile)
    {
        bballUserProfile.setCreateTime(DateUtils.getNowDate());
        return bballUserProfileMapper.insertBballUserProfile(bballUserProfile);
    }

    @Override
    public int updateBballUserProfile(BballUserProfile bballUserProfile)
    {
        bballUserProfile.setUpdateTime(DateUtils.getNowDate());
        return bballUserProfileMapper.updateBballUserProfile(bballUserProfile);
    }

    @Override
    public int incrementTotalSearches(Long userId)
    {
        // 确保用户画像存在
        getOrCreateProfile(userId);
        return bballUserProfileMapper.incrementTotalSearches(userId);
    }

    @Override
    public int deleteBballUserProfileByProfileIds(Long[] profileIds)
    {
        return bballUserProfileMapper.deleteBballUserProfileByProfileIds(profileIds);
    }

    @Override
    public int deleteBballUserProfileByProfileId(Long profileId)
    {
        return bballUserProfileMapper.deleteBballUserProfileByProfileId(profileId);
    }
}
