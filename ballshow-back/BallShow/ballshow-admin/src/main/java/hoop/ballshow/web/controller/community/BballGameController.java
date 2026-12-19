package hoop.ballshow.web.controller.community;

import hoop.ballshow.common.core.controller.BaseController;
import hoop.ballshow.common.core.domain.AjaxResult;
import hoop.ballshow.common.utils.SecurityUtils;
import hoop.ballshow.community.domain.BballGamePlayerRating;
import hoop.ballshow.community.domain.BballGameRating;
import hoop.ballshow.community.service.IBballGamePlayerRatingService;
import hoop.ballshow.community.service.IBballGameRatingService;
import hoop.ballshow.community.service.IBballPostService;
import hoop.ballshow.dashboard.client.NbaBoxScoreClient;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/**
 * 比赛论坛：比赛详情、球员评分、讨论
 */
@RestController
@RequestMapping("/community/game")
public class BballGameController extends BaseController
{
    @Autowired
    private IBballGameRatingService gameRatingService;

    @Autowired
    private IBballGamePlayerRatingService playerRatingService;

    @Autowired
    private IBballPostService bballPostService;

    @Autowired
    private NbaBoxScoreClient nbaBoxScoreClient;

    /** 获取比赛技术统计（球员得分、篮板等，来自 NBA API） */
    @PreAuthorize("isAuthenticated()")
    @GetMapping("/{gameId}/boxscore")
    public AjaxResult getBoxScore(@PathVariable String gameId)
    {
        Map<String, Object> data = nbaBoxScoreClient.getBoxScore(gameId);
        return success(data);
    }

    /** 提交/更新某球员评分（1-10分 + 评价） */
    @PreAuthorize("isAuthenticated()")
    @PostMapping("/{gameId}/player/{playerId}/rate")
    public AjaxResult submitPlayerRating(
            @PathVariable String gameId,
            @PathVariable String playerId,
            @RequestBody Map<String, Object> body)
    {
        Long userId = SecurityUtils.getUserId();
        Integer score = body != null && body.get("score") != null
                ? ((Number) body.get("score")).intValue() : null;
        String comment = body != null && body.get("comment") != null
                ? String.valueOf(body.get("comment")) : null;
        String playerName = body != null && body.get("playerName") != null
                ? String.valueOf(body.get("playerName")) : null;
        BballGamePlayerRating rating = playerRatingService.submitPlayerRating(
                gameId, playerId, playerName, userId, score, comment);
        return success(rating);
    }

    /** 获取当前用户对本场各球员的评分 */
    @PreAuthorize("isAuthenticated()")
    @GetMapping("/{gameId}/my-player-ratings")
    public AjaxResult getMyPlayerRatings(@PathVariable String gameId)
    {
        Long userId = SecurityUtils.getUserId();
        List<BballGamePlayerRating> list = playerRatingService.getMyRatingsForGame(gameId, userId);
        return success(list);
    }

    /** 获取各球员评分统计（平均分、人数、热门评论） */
    @PreAuthorize("isAuthenticated()")
    @GetMapping("/{gameId}/player-rating-stats")
    public AjaxResult getPlayerRatingStats(@PathVariable String gameId)
    {
        List<Map<String, Object>> stats = playerRatingService.getPlayerRatingStats(gameId);
        return success(stats);
    }

    /** 获取某球员在本场的全部评价（论坛式列表） */
    @PreAuthorize("isAuthenticated()")
    @GetMapping("/{gameId}/player/{playerId}/reviews")
    public AjaxResult getPlayerReviews(
            @PathVariable String gameId,
            @PathVariable String playerId)
    {
        List<Map<String, Object>> list = playerRatingService.getPlayerReviews(gameId, playerId);
        return success(list);
    }

    /** 查找或创建球员讨论主贴，供评分页评论区复用 */
    @PreAuthorize("isAuthenticated()")
    @PostMapping("/{gameId}/player/{playerId}/discussion-post")
    public AjaxResult ensurePlayerDiscussionPost(
            @PathVariable String gameId,
            @PathVariable String playerId,
            @RequestBody(required = false) Map<String, Object> body)
    {
        Long relatedPlayerId = parsePlayerId(playerId);
        if (relatedPlayerId == null)
        {
            return AjaxResult.error("playerId格式错误");
        }
        String playerName = body != null && body.get("playerName") != null
                ? String.valueOf(body.get("playerName")).trim() : "这位球员";
        return success(bballPostService.ensurePlayerDiscussionPost(gameId, relatedPlayerId, playerName));
    }

    @PreAuthorize("isAuthenticated()")
    @PostMapping("/{gameId}/rate")
    public AjaxResult submitRating(
            @PathVariable String gameId,
            @RequestBody Map<String, Object> body)
    {
        Long userId = SecurityUtils.getUserId();
        Integer score = body != null && body.get("score") != null
                ? ((Number) body.get("score")).intValue() : null;
        String comment = body != null && body.get("comment") != null
                ? String.valueOf(body.get("comment")) : null;
        BballGameRating rating = gameRatingService.submitRating(gameId, userId, score, comment);
        return success(rating);
    }

    /** 获取当前用户对本场的整体评分 */
    @PreAuthorize("isAuthenticated()")
    @GetMapping("/{gameId}/my-rating")
    public AjaxResult getMyRating(@PathVariable String gameId)
    {
        Long userId = SecurityUtils.getUserId();
        BballGameRating rating = gameRatingService.getMyRating(gameId, userId);
        return success(rating);
    }

    /** 获取本场评分统计（平均分、人数） */
    @PreAuthorize("isAuthenticated()")
    @GetMapping("/{gameId}/rating-stats")
    public AjaxResult getRatingStats(@PathVariable String gameId)
    {
        Map<String, Object> stats = gameRatingService.getGameRatingStats(gameId);
        return success(stats);
    }

    private Long parsePlayerId(String playerId)
    {
        try
        {
            return Long.valueOf(playerId);
        }
        catch (Exception ex)
        {
            return null;
        }
    }
}
