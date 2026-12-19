package hoop.ballshow.reid.service.impl;

import com.alibaba.fastjson2.JSON;
import hoop.ballshow.basketball.player.domain.BballGallery;
import hoop.ballshow.basketball.player.mapper.BballGalleryMapper;
import hoop.ballshow.common.utils.SecurityUtils;
import hoop.ballshow.reid.domain.BballReidFeedback;
import hoop.ballshow.reid.domain.BballReidTask;
import hoop.ballshow.reid.domain.ReidApiResult;
import hoop.ballshow.reid.domain.ReidFeedbackVO;
import hoop.ballshow.reid.mapper.BballReidFeedbackMapper;
import hoop.ballshow.reid.service.IBballReidFeedbackService;
import hoop.ballshow.reid.service.IBballReidTaskService;
import hoop.ballshow.reid.support.ReidGalleryMatchSupport;
import org.springframework.stereotype.Service;

import javax.annotation.Resource;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * ReID人工纠偏Service实现
 *
 * @author ballshow
 * @date 2026-03-09
 */
@Service
public class BballReidFeedbackServiceImpl implements IBballReidFeedbackService
{
    @Resource
    private BballReidFeedbackMapper feedbackMapper;

    @Resource
    private BballGalleryMapper galleryMapper;

    @Resource
    private IBballReidTaskService reidTaskService;

    @Override
    public int addFeedback(BballReidFeedback feedback)
    {
        feedback.setFeedbackUserId(SecurityUtils.getUserId());
        return feedbackMapper.insertBballReidFeedback(feedback);
    }

    @Override
    public List<BballReidFeedback> selectFeedbackList(BballReidFeedback feedback)
    {
        return feedbackMapper.selectBballReidFeedbackList(feedback);
    }

    @Override
    public List<ReidFeedbackVO> selectFeedbackListWithImg(BballReidFeedback feedback)
    {
        List<BballReidFeedback> list = feedbackMapper.selectBballReidFeedbackList(feedback);
        if (list == null || list.isEmpty()) return new ArrayList<>();

        List<String> imgIds = list.stream()
            .map(BballReidFeedback::getImgId)
            .filter(id -> id != null && !id.isEmpty())
            .distinct()
            .collect(Collectors.toList());

        Map<String, BballGallery> imgIdToGallery = new HashMap<>();
        if (!imgIds.isEmpty()) {
            List<BballGallery> galleries = galleryMapper.selectBballGalleryByImgLabels(
                    ReidGalleryMatchSupport.expandImgLabels(imgIds));
            if (galleries != null) {
                imgIdToGallery = ReidGalleryMatchSupport.buildGalleryMap(galleries);
            }
        }

        List<ReidFeedbackVO> result = new ArrayList<>(list.size());
        for (BballReidFeedback f : list) {
            ReidFeedbackVO vo = new ReidFeedbackVO();
            vo.setFeedbackId(f.getFeedbackId());
            vo.setTaskId(f.getTaskId());
            vo.setResultIndex(f.getResultIndex());
            vo.setImgId(f.getImgId());
            vo.setImgUrl(resolveFeedbackImageUrl(f, imgIdToGallery));
            vo.setOriginalScore(f.getOriginalScore());
            vo.setIsCorrect(f.getIsCorrect());
            vo.setCorrectPlayerId(f.getCorrectPlayerId());
            vo.setFeedbackUserId(f.getFeedbackUserId());
            vo.setCreateTime(f.getCreateTime());
            result.add(vo);
        }
        return result;
    }

    private String resolveFeedbackImageUrl(BballReidFeedback feedback, Map<String, BballGallery> imgIdToGallery)
    {
        String imgId = feedback.getImgId();
        BballGallery directGallery = ReidGalleryMatchSupport.findGallery(imgIdToGallery, imgId);
        String directUrl = ReidGalleryMatchSupport.resolveImageUrl(directGallery, imgId);
        if (directGallery != null && directGallery.getImgUrl() != null && !directGallery.getImgUrl().isEmpty()) {
            return directUrl;
        }

        String resultJsonUrl = resolveImageUrlFromTaskResult(feedback.getTaskId(), feedback.getResultIndex());
        if (resultJsonUrl != null && !resultJsonUrl.isEmpty()) {
            return resultJsonUrl;
        }
        if (directUrl != null && !directUrl.isEmpty()) {
            return directUrl;
        }
        if (imgId == null || imgId.isEmpty()) {
            return null;
        }
        try {
            Long galleryId = Long.valueOf(imgId);
            BballGallery gallery = galleryMapper.selectBballGalleryByImgId(galleryId);
            if (gallery != null) {
                return ReidGalleryMatchSupport.resolveImageUrl(gallery, imgId);
            }
        }
        catch (NumberFormatException ignored)
        {
        }

        return null;
    }

    private String resolveImageUrlFromTaskResult(Long taskId, Integer resultIndex)
    {
        if (taskId == null || resultIndex == null || resultIndex < 0) {
            return null;
        }

        BballReidTask task = reidTaskService.getTaskById(taskId);
        if (task == null || task.getResultJson() == null || task.getResultJson().isEmpty()) {
            return null;
        }

        try {
            ReidApiResult payload = JSON.parseObject(task.getResultJson(), ReidApiResult.class);
            if (payload == null || payload.getResults() == null || resultIndex >= payload.getResults().size()) {
                return null;
            }

            ReidApiResult.MatchItem item = payload.getResults().get(resultIndex);
            return item == null ? null : item.getImgUrl();
        }
        catch (Exception ignored)
        {
            return null;
        }
    }

    @Override
    public Map<String, Object> getFeedbackStats()
    {
        Map<String, Object> stats = feedbackMapper.selectFeedbackStats();
        Map<String, Object> recent = feedbackMapper.selectRecentFeedbackStats();

        // 合并结果
        Map<String, Object> result = new HashMap<>();
        if (stats != null)
        {
            result.putAll(stats);
        }
        else
        {
            result.put("totalFeedback", 0);
            result.put("correctCount", 0);
            result.put("incorrectCount", 0);
            result.put("accuracyRate", 0);
        }

        if (recent != null && recent.get("recentAccuracy") != null)
        {
            result.put("recentAccuracy", recent.get("recentAccuracy"));
        }
        else
        {
            result.put("recentAccuracy", 0);
        }

        return result;
    }
}
