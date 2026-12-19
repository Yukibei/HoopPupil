package hoop.ballshow.pose.vo;

import java.io.Serializable;
import java.util.List;

/**
 * 姿态球星匹配结果VO（返回给前端）
 *
 * @author ballshow
 * @date 2026-03-10
 */
public class PoseMatchVO implements Serializable
{
    private static final long serialVersionUID = 1L;

    /** 任务ID */
    private Long taskId;

    /** 识别出的动作类型 */
    private String actionType;

    /** TOP匹配球星列表 */
    private List<StarMatchItem> topMatches;

    /** 用户图片关键点 */
    private List<PoseAnalyzeVO.KeypointItem> userKeypoints;

    /** 处理耗时(ms) */
    private Integer costMs;

    public Long getTaskId() { return taskId; }
    public void setTaskId(Long taskId) { this.taskId = taskId; }
    public String getActionType() { return actionType; }
    public void setActionType(String actionType) { this.actionType = actionType; }
    public List<StarMatchItem> getTopMatches() { return topMatches; }
    public void setTopMatches(List<StarMatchItem> topMatches) { this.topMatches = topMatches; }
    public List<PoseAnalyzeVO.KeypointItem> getUserKeypoints() { return userKeypoints; }
    public void setUserKeypoints(List<PoseAnalyzeVO.KeypointItem> userKeypoints) { this.userKeypoints = userKeypoints; }
    public Integer getCostMs() { return costMs; }
    public void setCostMs(Integer costMs) { this.costMs = costMs; }

    /**
     * 匹配的球星信息
     */
    public static class StarMatchItem implements Serializable
    {
        private static final long serialVersionUID = 1L;

        /** 排名 */
        private Integer rank;

        /** 球星名 */
        private String starName;

        /** 相似度 0-1 */
        private Double similarity;

        /** 球星模板图片路径 */
        private String templateImg;

        /** nba-api 对应球员ID */
        private String playerId;

        /** nba-api 英文名 */
        private String playerName;

        /** 球队缩写 */
        private String teamAbbr;

        /** 头像地址 */
        private String avatarUrl;

        public Integer getRank() { return rank; }
        public void setRank(Integer rank) { this.rank = rank; }
        public String getStarName() { return starName; }
        public void setStarName(String starName) { this.starName = starName; }
        public Double getSimilarity() { return similarity; }
        public void setSimilarity(Double similarity) { this.similarity = similarity; }
        public String getTemplateImg() { return templateImg; }
        public void setTemplateImg(String templateImg) { this.templateImg = templateImg; }
        public String getPlayerId() { return playerId; }
        public void setPlayerId(String playerId) { this.playerId = playerId; }
        public String getPlayerName() { return playerName; }
        public void setPlayerName(String playerName) { this.playerName = playerName; }
        public String getTeamAbbr() { return teamAbbr; }
        public void setTeamAbbr(String teamAbbr) { this.teamAbbr = teamAbbr; }
        public String getAvatarUrl() { return avatarUrl; }
        public void setAvatarUrl(String avatarUrl) { this.avatarUrl = avatarUrl; }
    }
}
