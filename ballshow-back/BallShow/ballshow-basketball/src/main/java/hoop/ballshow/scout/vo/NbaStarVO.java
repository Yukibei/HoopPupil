package hoop.ballshow.scout.vo;

import java.io.Serializable;
import java.math.BigDecimal;
import java.util.List;

/**
 * NBA球星信息VO
 *
 * @author ballshow
 * @date 2026-03-15
 */
public class NbaStarVO implements Serializable
{
    private static final long serialVersionUID = 1L;

    /** 球星ID */
    private Long starId;

    /** 英文名 */
    private String playerName;

    /** 中文名 */
    private String playerNameZh;

    /** 位置 */
    private String position;

    /** 球队 */
    private String team;

    /** 头像URL */
    private String avatarUrl;

    /** 身高(cm) */
    private BigDecimal heightCm;

    /** 体重(kg) */
    private BigDecimal weightKg;

    /** 臂展(cm) */
    private BigDecimal wingspanCm;

    /** 场均得分 */
    private BigDecimal ppg;

    /** 场均篮板 */
    private BigDecimal rpg;

    /** 场均助攻 */
    private BigDecimal apg;

    /** 球风标签 */
    private List<String> styleTags;

    /** 球探简评 */
    private String scoutReport;

    // ========== getter/setter ==========

    public Long getStarId() { return starId; }
    public void setStarId(Long starId) { this.starId = starId; }
    public String getPlayerName() { return playerName; }
    public void setPlayerName(String playerName) { this.playerName = playerName; }
    public String getPlayerNameZh() { return playerNameZh; }
    public void setPlayerNameZh(String playerNameZh) { this.playerNameZh = playerNameZh; }
    public String getPosition() { return position; }
    public void setPosition(String position) { this.position = position; }
    public String getTeam() { return team; }
    public void setTeam(String team) { this.team = team; }
    public String getAvatarUrl() { return avatarUrl; }
    public void setAvatarUrl(String avatarUrl) { this.avatarUrl = avatarUrl; }
    public BigDecimal getHeightCm() { return heightCm; }
    public void setHeightCm(BigDecimal heightCm) { this.heightCm = heightCm; }
    public BigDecimal getWeightKg() { return weightKg; }
    public void setWeightKg(BigDecimal weightKg) { this.weightKg = weightKg; }
    public BigDecimal getWingspanCm() { return wingspanCm; }
    public void setWingspanCm(BigDecimal wingspanCm) { this.wingspanCm = wingspanCm; }
    public BigDecimal getPpg() { return ppg; }
    public void setPpg(BigDecimal ppg) { this.ppg = ppg; }
    public BigDecimal getRpg() { return rpg; }
    public void setRpg(BigDecimal rpg) { this.rpg = rpg; }
    public BigDecimal getApg() { return apg; }
    public void setApg(BigDecimal apg) { this.apg = apg; }
    public List<String> getStyleTags() { return styleTags; }
    public void setStyleTags(List<String> styleTags) { this.styleTags = styleTags; }
    public String getScoutReport() { return scoutReport; }
    public void setScoutReport(String scoutReport) { this.scoutReport = scoutReport; }
}
