package hoop.ballshow.ai.service.impl;

import hoop.ballshow.ai.cache.service.AiContentCacheService;
import hoop.ballshow.ai.cache.support.AiContentCacheHit;
import hoop.ballshow.ai.client.AiAvatarClient;
import hoop.ballshow.ai.client.AvatarStyleConfig;
import hoop.ballshow.ai.client.AvatarTaskResult;
import hoop.ballshow.ai.domain.BballAiAvatar;
import hoop.ballshow.ai.mapper.BballAiAvatarMapper;
import hoop.ballshow.ai.service.IAiAvatarService;
import hoop.ballshow.ai.service.support.AiAvatarCacheSupport;
import hoop.ballshow.common.config.RuoYiConfig;
import hoop.ballshow.common.exception.ServiceException;
import hoop.ballshow.common.utils.DateUtils;
import hoop.ballshow.common.utils.SecurityUtils;
import hoop.ballshow.common.utils.file.FileUploadUtils;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.util.DigestUtils;
import org.springframework.web.multipart.MultipartFile;

import javax.annotation.Resource;
import java.util.Arrays;
import java.util.List;
import java.util.concurrent.Executor;

@Service
public class AiAvatarServiceImpl implements IAiAvatarService
{
    private static final Logger log = LoggerFactory.getLogger(AiAvatarServiceImpl.class);
    private static final List<String> ALLOWED_EXTENSIONS = Arrays.asList("jpg", "jpeg", "png", "webp");
    private static final long MAX_FILE_SIZE = 5 * 1024 * 1024;

    @Autowired
    private BballAiAvatarMapper bballAiAvatarMapper;

    @Autowired
    private AiAvatarClient aiAvatarClient;

    @Autowired
    private AiContentCacheService aiContentCacheService;

    @Autowired
    private AiAvatarCacheSupport aiAvatarCacheSupport;

    @Resource(name = "aiTaskExecutor")
    private Executor aiTaskExecutor;

    @Override
    public BballAiAvatar generateAvatar(MultipartFile file, String style)
    {
        validateAvatarStyle(style);
        validateUploadFile(file);

        Long userId = SecurityUtils.getUserId();
        String operator = SecurityUtils.getUsername();
        String fileHash = buildFileHash(file);
        AiContentCacheHit cacheHit = aiContentCacheService.findHit(
            aiAvatarCacheSupport.buildAvatarLookup(userId, style, fileHash)
        );
        if (cacheHit != null && cacheHit.getSourceRecordId() != null)
        {
            return selectAvatarByAvatarId(cacheHit.getSourceRecordId());
        }

        String sourceImgPath = uploadSourceFile(file);
        BballAiAvatar avatar = buildPendingAvatar(userId, operator, sourceImgPath, style);
        bballAiAvatarMapper.insertBballAiAvatar(avatar);

        aiTaskExecutor.execute(
            () -> asyncGenerateAvatar(avatar.getAvatarId(), sourceImgPath, style, fileHash, userId, operator)
        );
        return avatar;
    }

    @Override
    public BballAiAvatar selectAvatarByAvatarId(Long avatarId)
    {
        BballAiAvatar avatar = bballAiAvatarMapper.selectBballAiAvatarByAvatarId(avatarId);
        ensureAvatarOwnership(avatar);
        return avatar;
    }

    @Override
    public List<BballAiAvatar> selectAvatarListByUserId(Long userId)
    {
        BballAiAvatar query = new BballAiAvatar();
        query.setUserId(userId);
        return bballAiAvatarMapper.selectBballAiAvatarList(query);
    }

    @Override
    public String getFinishedAvatarPath(Long avatarId)
    {
        BballAiAvatar avatar = bballAiAvatarMapper.selectBballAiAvatarByAvatarId(avatarId);
        if (avatar == null)
        {
            throw new ServiceException("头像记录不存在");
        }
        ensureAvatarOwnership(avatar);
        if (!"1".equals(avatar.getStatus()))
        {
            throw new ServiceException("头像尚未生成完成");
        }
        return avatar.getResultImg();
    }

    @Override
    public int deleteAvatarByAvatarIds(Long[] avatarIds)
    {
        return bballAiAvatarMapper.deleteBballAiAvatarByAvatarIds(avatarIds);
    }

    @Override
    public BballAiAvatar generateJersey(Long avatarId, String team, Integer number, String name)
    {
        if (!AvatarStyleConfig.isSupportedTeam(team))
        {
            throw new ServiceException("不支持的球队: " + team, 9009);
        }

        BballAiAvatar source = bballAiAvatarMapper.selectBballAiAvatarByAvatarId(avatarId);
        if (source == null)
        {
            throw new ServiceException("源头像不存在");
        }
        ensureAvatarOwnership(source);
        if (!"1".equals(source.getStatus()))
        {
            throw new ServiceException("源头像尚未生成完成，无法生成球衣版本");
        }

        Long userId = SecurityUtils.getUserId();
        String operator = SecurityUtils.getUsername();
        AiContentCacheHit cacheHit = aiContentCacheService.findHit(
            aiAvatarCacheSupport.buildJerseyLookup(userId, source.getAvatarId(), team, number, name)
        );
        if (cacheHit != null && cacheHit.getSourceRecordId() != null)
        {
            return selectAvatarByAvatarId(cacheHit.getSourceRecordId());
        }

        BballAiAvatar avatar = buildPendingAvatar(userId, operator, source.getResultImg(), "jersey_" + team);
        bballAiAvatarMapper.insertBballAiAvatar(avatar);

        aiTaskExecutor.execute(
            () -> asyncGenerateJersey(
                avatar.getAvatarId(), source.getResultImg(), team, number, name, userId, operator, source.getAvatarId()
            )
        );
        return avatar;
    }

    public void asyncGenerateAvatar(Long avatarId, String sourceImgPath, String style,
                                    String fileHash, Long userId, String operator)
    {
        BballAiAvatar update = new BballAiAvatar();
        update.setAvatarId(avatarId);

        try
        {
            AvatarTaskResult result = aiAvatarClient.submitTask(sourceImgPath, style);
            fillTaskResult(update, result);
            bballAiAvatarMapper.updateBballAiAvatar(update);
            if ("done".equals(result.getStatus()))
            {
                aiContentCacheService.save(
                    aiAvatarCacheSupport.buildAvatarSaveRequest(
                        avatarId, userId, operator, style, fileHash, update.getResultImg()
                    )
                );
            }
        }
        catch (Exception e)
        {
            log.error("异步生成头像失败, avatarId={}: {}", avatarId, e.getMessage(), e);
            update.setStatus("2");
            update.setErrorMsg("生成异常: " + e.getMessage());
            update.setUpdateTime(DateUtils.getNowDate());
            bballAiAvatarMapper.updateBballAiAvatar(update);
        }
    }

    public void asyncGenerateJersey(Long avatarId, String sourceImgPath, String team,
                                    Integer number, String name, Long userId,
                                    String operator, Long sourceAvatarId)
    {
        BballAiAvatar update = new BballAiAvatar();
        update.setAvatarId(avatarId);

        try
        {
            AvatarTaskResult result = aiAvatarClient.submitJerseyTask(sourceImgPath, team, number, name);
            fillTaskResult(update, result);
            bballAiAvatarMapper.updateBballAiAvatar(update);
            if ("done".equals(result.getStatus()))
            {
                aiContentCacheService.save(
                    aiAvatarCacheSupport.buildJerseySaveRequest(
                        avatarId, userId, operator, sourceAvatarId, team, number, name, update.getResultImg()
                    )
                );
            }
        }
        catch (Exception e)
        {
            log.error("异步生成球衣头像失败, avatarId={}: {}", avatarId, e.getMessage(), e);
            update.setStatus("2");
            update.setErrorMsg("球衣生成异常: " + e.getMessage());
            update.setUpdateTime(DateUtils.getNowDate());
            bballAiAvatarMapper.updateBballAiAvatar(update);
        }
    }

    private void validateAvatarStyle(String style)
    {
        if (!AvatarStyleConfig.isSupported(style))
        {
            throw new ServiceException("风格不支持: " + style, 9009);
        }
    }

    private void validateUploadFile(MultipartFile file)
    {
        if (file.getSize() > MAX_FILE_SIZE)
        {
            throw new ServiceException("图片文件不能超过5MB");
        }

        String extension = getFileExtension(file.getOriginalFilename());
        if (!ALLOWED_EXTENSIONS.contains(extension.toLowerCase()))
        {
            throw new ServiceException("仅支持jpg/jpeg/png/webp格式");
        }
    }

    private String uploadSourceFile(MultipartFile file)
    {
        try
        {
            return FileUploadUtils.upload(RuoYiConfig.getAvatarPath(), file);
        }
        catch (Exception e)
        {
            throw new ServiceException("文件上传失败: " + e.getMessage());
        }
    }

    private BballAiAvatar buildPendingAvatar(Long userId, String operator, String sourceImg, String style)
    {
        BballAiAvatar avatar = new BballAiAvatar();
        avatar.setUserId(userId);
        avatar.setSourceImg(sourceImg);
        avatar.setStyle(style);
        avatar.setStatus("0");
        avatar.setProvider(aiAvatarClient.getProviderName());
        avatar.setCreateBy(operator);
        avatar.setCreateTime(DateUtils.getNowDate());
        return avatar;
    }

    private void fillTaskResult(BballAiAvatar update, AvatarTaskResult result)
    {
        update.setProviderTaskId(result.getExternalTaskId());
        update.setUpdateTime(DateUtils.getNowDate());

        if ("done".equals(result.getStatus()))
        {
            update.setStatus("1");
            update.setResultImg(result.getResultImgUrl());
            update.setCostMs(result.getCostMs());
            return;
        }

        if ("failed".equals(result.getStatus()))
        {
            update.setStatus("2");
            update.setErrorMsg(result.getErrorMsg());
            return;
        }

        update.setStatus("0");
    }

    private void ensureAvatarOwnership(BballAiAvatar avatar)
    {
        if (avatar == null)
        {
            return;
        }
        Long currentUserId = SecurityUtils.getUserId();
        if (currentUserId != null && avatar.getUserId() != null && !currentUserId.equals(avatar.getUserId()))
        {
            throw new ServiceException("无权访问该头像任务");
        }
    }

    private String getFileExtension(String filename)
    {
        if (filename == null || !filename.contains("."))
        {
            return "";
        }
        return filename.substring(filename.lastIndexOf(".") + 1);
    }

    private String buildFileHash(MultipartFile file)
    {
        try
        {
            return DigestUtils.md5DigestAsHex(file.getInputStream());
        }
        catch (Exception e)
        {
            throw new ServiceException("头像文件指纹计算失败: " + e.getMessage());
        }
    }
}
