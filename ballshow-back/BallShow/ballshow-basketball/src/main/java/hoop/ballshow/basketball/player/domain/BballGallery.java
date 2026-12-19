package hoop.ballshow.basketball.player.domain;

import org.apache.commons.lang3.builder.ToStringBuilder;
import org.apache.commons.lang3.builder.ToStringStyle;
import hoop.ballshow.common.annotation.Excel;
import hoop.ballshow.common.core.domain.BaseEntity;

/**
 * Gallery图片库管理对象 bball_gallery
 *
 * @author yuki
 * @date 2026-03-03
 */
public class BballGallery extends BaseEntity
{
    private static final long serialVersionUID = 1L;

    /** 图片ID */
    private Long imgId;

    /** 关联比赛ID */
    @Excel(name = "关联比赛ID")
    private Long matchId;

    /** 关联球员ID */
    @Excel(name = "关联球员ID")
    private Long playerId;

    /** 图片存储路径 */
    @Excel(name = "图片存储路径")
    private String imgUrl;

    /** 算法侧图片ID（与算法组对齐） */
    @Excel(name = "算法侧图片ID", readConverterExp = "与=算法组对齐")
    private String imgLabel;

    /** 图片类型(query/gallery) */
    @Excel(name = "图片类型(query/gallery)")
    private String imgType;

    /** 场景标签(投篮/运球/防守) */
    @Excel(name = "场景标签(投篮/运球/防守)")
    private String sceneTag;

    /** 来源(upload/capture) */
    @Excel(name = "来源(upload/capture)")
    private String source;

    /** 文件大小(字节) */
    @Excel(name = "文件大小(字节)")
    private Long fileSize;

    /** 图片宽度(px) */
    @Excel(name = "图片宽度(px)")
    private Long imgWidth;

    /** 图片高度(px) */
    @Excel(name = "图片高度(px)")
    private Long imgHeight;

    /** 删除标志（0存在 2删除） */
    private String delFlag;

    public void setImgId(Long imgId)
    {
        this.imgId = imgId;
    }

    public Long getImgId()
    {
        return imgId;
    }

    public void setMatchId(Long matchId)
    {
        this.matchId = matchId;
    }

    public Long getMatchId()
    {
        return matchId;
    }

    public void setPlayerId(Long playerId)
    {
        this.playerId = playerId;
    }

    public Long getPlayerId()
    {
        return playerId;
    }

    public void setImgUrl(String imgUrl)
    {
        this.imgUrl = imgUrl;
    }

    public String getImgUrl()
    {
        return imgUrl;
    }

    public void setImgLabel(String imgLabel)
    {
        this.imgLabel = imgLabel;
    }

    public String getImgLabel()
    {
        return imgLabel;
    }

    public void setImgType(String imgType)
    {
        this.imgType = imgType;
    }

    public String getImgType()
    {
        return imgType;
    }

    public void setSceneTag(String sceneTag)
    {
        this.sceneTag = sceneTag;
    }

    public String getSceneTag()
    {
        return sceneTag;
    }

    public void setSource(String source)
    {
        this.source = source;
    }

    public String getSource()
    {
        return source;
    }

    public void setFileSize(Long fileSize)
    {
        this.fileSize = fileSize;
    }

    public Long getFileSize()
    {
        return fileSize;
    }

    public void setImgWidth(Long imgWidth)
    {
        this.imgWidth = imgWidth;
    }

    public Long getImgWidth()
    {
        return imgWidth;
    }

    public void setImgHeight(Long imgHeight)
    {
        this.imgHeight = imgHeight;
    }

    public Long getImgHeight()
    {
        return imgHeight;
    }

    public void setDelFlag(String delFlag)
    {
        this.delFlag = delFlag;
    }

    public String getDelFlag()
    {
        return delFlag;
    }

    @Override
    public String toString() {
        return new ToStringBuilder(this,ToStringStyle.MULTI_LINE_STYLE)
            .append("imgId", getImgId())
            .append("matchId", getMatchId())
            .append("playerId", getPlayerId())
            .append("imgUrl", getImgUrl())
            .append("imgLabel", getImgLabel())
            .append("imgType", getImgType())
            .append("sceneTag", getSceneTag())
            .append("source", getSource())
            .append("fileSize", getFileSize())
            .append("imgWidth", getImgWidth())
            .append("imgHeight", getImgHeight())
            .append("remark", getRemark())
            .append("createBy", getCreateBy())
            .append("createTime", getCreateTime())
            .append("updateBy", getUpdateBy())
            .append("updateTime", getUpdateTime())
            .append("delFlag", getDelFlag())
            .toString();
    }
}
