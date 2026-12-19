package hoop.ballshow.ai.service;

import java.util.List;
import hoop.ballshow.ai.domain.BballAiAvatar;
import org.springframework.web.multipart.MultipartFile;

/**
 * AI头像生成Service接口
 *
 * @author ballshow
 * @date 2026-03-10
 */
public interface IAiAvatarService
{
    /**
     * 提交头像生成任务
     *
     * @param file  用户上传的照片
     * @param style 风格(slam_dunk/kuroko/youth)
     * @return 创建的头像任务记录
     */
    public BballAiAvatar generateAvatar(MultipartFile file, String style);

    /**
     * 查询头像任务结果
     */
    public BballAiAvatar selectAvatarByAvatarId(Long avatarId);

    /**
     * 查询用户的头像列表
     */
    public List<BballAiAvatar> selectAvatarListByUserId(Long userId);

    /**
     * 获取已生成完成的头像路径(供Controller调用ISysUserService更新头像)
     *
     * @param avatarId 头像ID
     * @return 生成完成的头像路径，未完成则返回null
     */
    public String getFinishedAvatarPath(Long avatarId);

    /**
     * 批量删除头像记录(逻辑删除)
     */
    public int deleteAvatarByAvatarIds(Long[] avatarIds);

    /**
     * 基于已生成的头像，用AI生成球衣版本
     *
     * @param avatarId 源头像ID(必须已生成完成)
     * @param team     球队英文标识(如 lakers)
     * @param number   球衣号码
     * @param name     球衣名字
     * @return 新创建的头像任务记录
     */
    public BballAiAvatar generateJersey(Long avatarId, String team, Integer number, String name);
}
