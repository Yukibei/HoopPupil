package hoop.ballshow.dashboard.vo;

import java.io.Serializable;

/**
 * 球员能力雷达图VO
 */
public class PlayerAbilityVO implements Serializable {
    private static final long serialVersionUID = 1L;

    private Long playerId;
    private String playerName;
    private String position;
    private double shooting;
    private double rebounding;
    private double passing;
    private double defense;
    private double speed;
    private double stamina;

    public Long getPlayerId() {
        return playerId;
    }

    public void setPlayerId(Long playerId) {
        this.playerId = playerId;
    }

    public String getPlayerName() {
        return playerName;
    }

    public void setPlayerName(String playerName) {
        this.playerName = playerName;
    }

    public String getPosition() {
        return position;
    }

    public void setPosition(String position) {
        this.position = position;
    }

    public double getShooting() {
        return shooting;
    }

    public void setShooting(double shooting) {
        this.shooting = shooting;
    }

    public double getRebounding() {
        return rebounding;
    }

    public void setRebounding(double rebounding) {
        this.rebounding = rebounding;
    }

    public double getPassing() {
        return passing;
    }

    public void setPassing(double passing) {
        this.passing = passing;
    }

    public double getDefense() {
        return defense;
    }

    public void setDefense(double defense) {
        this.defense = defense;
    }

    public double getSpeed() {
        return speed;
    }

    public void setSpeed(double speed) {
        this.speed = speed;
    }

    public double getStamina() {
        return stamina;
    }

    public void setStamina(double stamina) {
        this.stamina = stamina;
    }
}
