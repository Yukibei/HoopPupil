package hoop.ballshow.dashboard.service.impl;

import hoop.ballshow.basketball.match.mapper.BballMatchMapper;
import hoop.ballshow.basketball.player.mapper.BballGalleryMapper;
import hoop.ballshow.basketball.player.mapper.BballPlayerMapper;
import hoop.ballshow.basketball.player.mapper.BballTeamMapper;
import hoop.ballshow.community.mapper.BballPostMapper;
import hoop.ballshow.dashboard.service.IDashboardService;
import hoop.ballshow.dashboard.service.client.NbaScheduleRemoteClient;
import hoop.ballshow.dashboard.service.client.NbaStatsRemoteClient;
import hoop.ballshow.dashboard.service.support.NbaSchedulePersistenceSupport;
import hoop.ballshow.dashboard.service.support.NbaScheduleStatusSnapshot;
import hoop.ballshow.dashboard.vo.DashboardSummaryVO;
import hoop.ballshow.dashboard.vo.HotPlayerVO;
import hoop.ballshow.dashboard.vo.MatchTypeDistVO;
import hoop.ballshow.dashboard.vo.PlayerAbilityVO;
import hoop.ballshow.dashboard.vo.PlayerPositionDistVO;
import hoop.ballshow.dashboard.vo.RecentActivityVO;
import hoop.ballshow.dashboard.vo.ReidTrendVO;
import hoop.ballshow.dashboard.vo.TeamRankVO;
import hoop.ballshow.dashboard.vo.UserLocationVO;
import hoop.ballshow.market.mapper.BballShoeTradeMapper;
import hoop.ballshow.reid.mapper.BballReidFeedbackMapper;
import hoop.ballshow.reid.mapper.BballReidTaskMapper;
import hoop.ballshow.reid.mapper.BballReidVideoTaskMapper;
import org.springframework.stereotype.Service;

import javax.annotation.Resource;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;

/**
 * 数据大屏Service实现
 *
 * @author ballshow
 * @date 2026-03-09
 */
@Service
public class DashboardServiceImpl implements IDashboardService
{
    @Resource
    private BballPlayerMapper playerMapper;

    @Resource
    private BballTeamMapper teamMapper;

    @Resource
    private BballMatchMapper matchMapper;

    @Resource
    private BballGalleryMapper galleryMapper;

    @Resource
    private BballReidTaskMapper reidTaskMapper;

    @Resource
    private BballPostMapper postMapper;

    @Resource
    private BballReidVideoTaskMapper videoTaskMapper;

    @Resource
    private BballReidFeedbackMapper feedbackMapper;

    @Resource
    private BballShoeTradeMapper shoeTradeMapper;

    @Resource
    private NbaSchedulePersistenceSupport nbaSchedulePersistenceSupport;

    @Resource
    private NbaScheduleRemoteClient nbaScheduleRemoteClient;

    @Resource
    private NbaStatsRemoteClient nbaStatsRemoteClient;

    @Override
    public DashboardSummaryVO getSummary()
    {
        DashboardSummaryVO vo = new DashboardSummaryVO();
        vo.setPlayerCount(playerMapper.countAll());
        vo.setTeamCount(teamMapper.countAll());
        vo.setMatchCount(matchMapper.countAll());
        vo.setGalleryCount(galleryMapper.countAll());
        vo.setTodaySearchCount(reidTaskMapper.countToday());
        vo.setTotalSearchCount(reidTaskMapper.countAll());
        vo.setPostCount(postMapper.countAll());
        vo.setTodayActiveUsers(reidTaskMapper.countTodayActiveUsers());

        vo.setReidTaskCount(reidTaskMapper.countAll());
        vo.setVideoTaskCount(videoTaskMapper.countAll());
        vo.setFeedbackCount(feedbackMapper.countAll());
        vo.setSuccessRate(reidTaskMapper.selectSuccessRate());
        vo.setAvgResponseTime(reidTaskMapper.selectAvgResponseTime());
        vo.setTradeCount(shoeTradeMapper.countAll());
        vo.setCompletedTradeCount(shoeTradeMapper.countCompleted());
        Double totalTradeAmount = shoeTradeMapper.sumCompletedAmount();
        vo.setTotalTradeAmount(totalTradeAmount != null ? totalTradeAmount : 0D);
        return vo;
    }

    @Override
    public List<ReidTrendVO> getReidTrend(int days)
    {
        return reidTaskMapper.selectReidTrend(days);
    }

    @Override
    public List<HotPlayerVO> getHotPlayers(int limit)
    {
        return reidTaskMapper.selectHotPlayers(limit);
    }

    @Override
    public List<RecentActivityVO> getRecentActivity(int limit)
    {
        int halfLimit = Math.max(limit / 2, 5);
        List<RecentActivityVO> reidActivities = reidTaskMapper.selectRecentReidActivity(halfLimit);
        List<RecentActivityVO> postActivities = postMapper.selectRecentPostActivity(halfLimit);

        List<RecentActivityVO> merged = new ArrayList<>();
        merged.addAll(reidActivities);
        merged.addAll(postActivities);
        merged.sort(Comparator.comparing(RecentActivityVO::getTime).reversed());
        if (merged.size() > limit)
        {
            return merged.subList(0, limit);
        }
        return merged;
    }

    @Override
    public List<TeamRankVO> getTeamRank()
    {
        return matchMapper.selectTeamRank();
    }

    @Override
    public List<PlayerAbilityVO> getPlayerAbility()
    {
        return playerMapper.selectPlayerAbility();
    }

    @Override
    public List<MatchTypeDistVO> getMatchTypeDist()
    {
        return matchMapper.selectMatchTypeDist();
    }

    @Override
    public List<PlayerPositionDistVO> getPlayerPositionDist()
    {
        return playerMapper.selectPlayerPositionDist();
    }

    @Override
    public List<UserLocationVO> getUserLocation()
    {
        String[][] regions = {
            {"北京", "北京市", "3987"}, {"天津", "天津市", "1584"},
            {"河北", "石家庄市", "2198"}, {"山西", "太原市", "1532"},
            {"内蒙古", "呼和浩特市", "1262"}, {"辽宁", "沈阳市", "2312"},
            {"吉林", "长春市", "1188"}, {"黑龙江", "哈尔滨市", "876"},
            {"上海", "上海市", "4856"}, {"江苏", "南京市", "3621"},
            {"浙江", "杭州市", "3743"}, {"安徽", "合肥市", "2221"},
            {"福建", "福州市", "2889"}, {"江西", "南昌市", "1665"},
            {"山东", "济南市", "3423"}, {"河南", "郑州市", "2356"},
            {"湖北", "武汉市", "3487"}, {"湖南", "长沙市", "2187"},
            {"广东", "广州市", "6256"}, {"广西", "南宁市", "1118"},
            {"海南", "海口市", "858"}, {"重庆", "重庆市", "2176"},
            {"四川", "成都市", "3534"}, {"贵州", "贵阳市", "1105"},
            {"云南", "昆明市", "1448"}, {"西藏", "拉萨市", "428"},
            {"陕西", "西安市", "2254"}, {"甘肃", "兰州市", "1092"},
            {"青海", "西宁市", "538"}, {"宁夏", "银川市", "645"},
            {"新疆", "乌鲁木齐市", "868"}, {"台湾", "台北市", "2156"},
            {"香港", "香港", "1895"}, {"澳门", "澳门", "622"}
        };
        List<UserLocationVO> list = new ArrayList<>(regions.length);
        for (String[] r : regions)
        {
            UserLocationVO vo = new UserLocationVO();
            vo.setProvince(r[0]);
            vo.setCity(r[1]);
            vo.setSearchCount(Integer.parseInt(r[2]));
            vo.setUserCount(Integer.parseInt(r[2]));
            list.add(vo);
        }
        return list;
    }

    @Override
    public List<TeamRankVO> getTeamPlayerDist()
    {
        return playerMapper.selectTeamPlayerDist();
    }

    @Override
    public List<Map<String, Object>> getNbaSchedule()
    {
        return nbaSchedulePersistenceSupport.resolveTodaySchedule(nbaScheduleRemoteClient::fetchTodaySchedule);
    }

    @Override
    public List<Map<String, Object>> getNbaScheduleByDate(String date)
    {
        return nbaScheduleRemoteClient.fetchScheduleByDate(date);
    }

    @Override
    public Map<String, Object> getNbaStandings(String season)
    {
        return nbaStatsRemoteClient.fetchStandings(season);
    }

    @Override
    public Map<String, Object> getNbaSpotlights(String season)
    {
        return nbaStatsRemoteClient.fetchSpotlights(season);
    }

    @Override
    public List<Map<String, Object>> refreshNbaSchedule()
    {
        return nbaSchedulePersistenceSupport.refreshTodaySchedule(nbaScheduleRemoteClient::fetchTodaySchedule);
    }

    @Override
    public List<Map<String, Object>> refreshScheduleByDate(String date)
    {
        return nbaSchedulePersistenceSupport.refreshScheduleByDate(date, () -> nbaScheduleRemoteClient.fetchScheduleByDate(date));
    }

    @Override
    public NbaScheduleStatusSnapshot getNbaScheduleStatus()
    {
        return nbaSchedulePersistenceSupport.getTodayScheduleStatus();
    }

    @Override
    public List<Map<String, Object>> getTradeTrend(int days)
    {
        return shoeTradeMapper.selectTradeTrend(days);
    }
}
