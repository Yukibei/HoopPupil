package hoop.ballshow.ai.domain;

import org.apache.commons.lang3.builder.ToStringBuilder;
import org.apache.commons.lang3.builder.ToStringStyle;
import hoop.ballshow.common.annotation.Excel;
import hoop.ballshow.common.core.domain.BaseEntity;

/**
 * AI视频创作对象 bball_ai_video
 *
 * @author yuki
 * @date 2026-03-04
 */
public class BballAiVideo extends BaseEntity
{
    private static final long serialVersionUID = 1L;

    /** 视频ID */
    private Long videoId;

    /** 创建用户ID */
    @Excel(name = "用户ID")
    private Long userId;

    /** 关联球员ID */
    @Excel(name = "球员ID")
    private Long playerId;

    /** 类型(highlight/star_compare/custom) */
    @Excel(name = "视频类型", readConverterExp = "highlight=个人集锦,star_compare=球星对比,custom=自定义")
    private String videoType;

    /** 视频标题 */
    @Excel(name = "标题")
    private String title;

    /** 素材图片ID列表(JSON数组) */
    private String sourceImgIds;

    /** 素材来源比赛ID */
    private Long sourceMatchId;

    /** 对比球星名 */
    @Excel(name = "对比球星")
    private String starPlayerName;

    /** 对比NBA球星ID */
    private Long nbaStarId;

    /** 【新增】创意描述/提示词 */
    @Excel(name = "创意描述")
    private String prompt;

    /** 【新增】输入类型(text-文字生成/image-图生视频/video-视频合成) */
    @Excel(name = "输入类型", readConverterExp = "text=文字生成,image=图生视频,video=视频合成")
    private String inputType;

    /** 【新增】输入素材URL(图片或视频) */
    private String inputUrl;

    /** 【新增】宽高比(16:9/9:16/1:1) */
    private String aspectRatio;

    /** 【新增】AI模型版本 */
    private String aiModel;

    /** AI服务商 */
    private String aiProvider;

    /** 【阶段五新增】外部API任务ID */
    private String providerTaskId;

    /** 【阶段五新增】回调地址 */
    private String callbackUrl;

    /** 风格 */
    @Excel(name = "风格")
    private String style;

    /** 目标时长(秒) */
    @Excel(name = "时长(秒)")
    private Integer duration;

    /** 状态(0待处理 1处理中 2完成 3失败) */
    @Excel(name = "状态", readConverterExp = "0=待处理,1=处理中,2=完成,3=失败")
    private String status;

    /** 生成视频URL */
    private String videoUrl;

    /** 缩略图URL */
    private String thumbnailUrl;

    /** 【阶段五新增】自定义封面URL */
    private String coverUrl;

    /** 生成耗时(秒) */
    private Integer costSeconds;

    /** 错误信息 */
    private String errorMsg;

    /** 播放次数 */
    @Excel(name = "播放次数")
    private Integer viewCount;

    /** 点赞数 */
    @Excel(name = "点赞数")
    private Integer likeCount;

    /** 分享数 */
    @Excel(name = "分享数")
    private Integer shareCount;

    /** 删除标志 */
    private String delFlag;

    public void setVideoId(Long videoId) { this.videoId = videoId; }
    public Long getVideoId() { return videoId; }
    public void setUserId(Long userId) { this.userId = userId; }
    public Long getUserId() { return userId; }
    public void setPlayerId(Long playerId) { this.playerId = playerId; }
    public Long getPlayerId() { return playerId; }
    public void setVideoType(String videoType) { this.videoType = videoType; }
    public String getVideoType() { return videoType; }
    public void setTitle(String title) { this.title = title; }
    public String getTitle() { return title; }
    public void setSourceImgIds(String sourceImgIds) { this.sourceImgIds = sourceImgIds; }
    public String getSourceImgIds() { return sourceImgIds; }
    public void setSourceMatchId(Long sourceMatchId) { this.sourceMatchId = sourceMatchId; }
    public Long getSourceMatchId() { return sourceMatchId; }
    public void setStarPlayerName(String starPlayerName) { this.starPlayerName = starPlayerName; }
    public String getStarPlayerName() { return starPlayerName; }
    public void setNbaStarId(Long nbaStarId) { this.nbaStarId = nbaStarId; }
    public Long getNbaStarId() { return nbaStarId; }
    public void setPrompt(String prompt) { this.prompt = prompt; }
    public String getPrompt() { return prompt; }
    public void setInputType(String inputType) { this.inputType = inputType; }
    public String getInputType() { return inputType; }
    public void setInputUrl(String inputUrl) { this.inputUrl = inputUrl; }
    public String getInputUrl() { return inputUrl; }
    public void setAspectRatio(String aspectRatio) { this.aspectRatio = aspectRatio; }
    public String getAspectRatio() { return aspectRatio; }
    public void setAiModel(String aiModel) { this.aiModel = aiModel; }
    public String getAiModel() { return aiModel; }
    public void setAiProvider(String aiProvider) { this.aiProvider = aiProvider; }
    public String getAiProvider() { return aiProvider; }
    public void setProviderTaskId(String providerTaskId) { this.providerTaskId = providerTaskId; }
    public String getProviderTaskId() { return providerTaskId; }
    public void setCallbackUrl(String callbackUrl) { this.callbackUrl = callbackUrl; }
    public String getCallbackUrl() { return callbackUrl; }
    public void setStyle(String style) { this.style = style; }
    public String getStyle() { return style; }
    public void setDuration(Integer duration) { this.duration = duration; }
    public Integer getDuration() { return duration; }
    public void setStatus(String status) { this.status = status; }
    public String getStatus() { return status; }
    public void setVideoUrl(String videoUrl) { this.videoUrl = videoUrl; }
    public String getVideoUrl() { return videoUrl; }
    public void setThumbnailUrl(String thumbnailUrl) { this.thumbnailUrl = thumbnailUrl; }
    public String getThumbnailUrl() { return thumbnailUrl; }
    public void setCoverUrl(String coverUrl) { this.coverUrl = coverUrl; }
    public String getCoverUrl() { return coverUrl; }
    public void setCostSeconds(Integer costSeconds) { this.costSeconds = costSeconds; }
    public Integer getCostSeconds() { return costSeconds; }
    public void setErrorMsg(String errorMsg) { this.errorMsg = errorMsg; }
    public String getErrorMsg() { return errorMsg; }
    public void setViewCount(Integer viewCount) { this.viewCount = viewCount; }
    public Integer getViewCount() { return viewCount; }
    public void setLikeCount(Integer likeCount) { this.likeCount = likeCount; }
    public Integer getLikeCount() { return likeCount; }
    public void setShareCount(Integer shareCount) { this.shareCount = shareCount; }
    public Integer getShareCount() { return shareCount; }
    public void setDelFlag(String delFlag) { this.delFlag = delFlag; }
    public String getDelFlag() { return delFlag; }

    @Override
    public String toString() {
        return new ToStringBuilder(this,ToStringStyle.MULTI_LINE_STYLE)
                .append("videoId", getVideoId())
                .append("userId", getUserId())
                .append("playerId", getPlayerId())
                .append("videoType", getVideoType())
                .append("title", getTitle())
                .append("prompt", getPrompt())
                .append("inputType", getInputType())
                .append("inputUrl", getInputUrl())
                .append("aspectRatio", getAspectRatio())
                .append("aiModel", getAiModel())
                .append("aiProvider", getAiProvider())
                .append("status", getStatus())
                .append("videoUrl", getVideoUrl())
                .append("viewCount", getViewCount())
                .append("createTime", getCreateTime())
                .toString();
    }
}