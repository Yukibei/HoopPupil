package hoop.ballshow.web.controller.system;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import com.alibaba.fastjson2.JSON;
import hoop.ballshow.common.annotation.Log;
import hoop.ballshow.common.config.RuoYiConfig;
import hoop.ballshow.common.core.controller.BaseController;
import hoop.ballshow.common.core.domain.AjaxResult;
import hoop.ballshow.common.core.domain.entity.SysUser;
import hoop.ballshow.common.core.domain.model.LoginUser;
import hoop.ballshow.common.enums.BusinessType;
import hoop.ballshow.common.utils.DateUtils;
import hoop.ballshow.common.utils.SecurityUtils;
import hoop.ballshow.common.utils.StringUtils;
import hoop.ballshow.common.utils.file.FileUploadUtils;
import hoop.ballshow.common.utils.file.FileUtils;
import hoop.ballshow.common.utils.file.MimeTypeUtils;
import hoop.ballshow.framework.web.service.TokenService;
import hoop.ballshow.system.domain.SysUserSocial;
import hoop.ballshow.system.mapper.SysUserSocialMapper;
import hoop.ballshow.system.service.ISysUserService;

/**
 * 个人信息 业务处理
 * 
 * @author ruoyi
 */
@RestController
@RequestMapping("/system/user/profile")
public class SysProfileController extends BaseController
{
    @Autowired
    private ISysUserService userService;

    @Autowired
    private TokenService tokenService;

    @Autowired
    private SysUserSocialMapper userSocialMapper;

    /** 支持的第三方平台列表（与前端 SocialAccounts 一致） */
    private static final List<Map<String, Object>> SUPPORTED_PROVIDERS = new ArrayList<>();
    static
    {
        Map<String, Object> github = new HashMap<>();
        github.put("id", "github");
        github.put("name", "GitHub");
        SUPPORTED_PROVIDERS.add(github);
        Map<String, Object> google = new HashMap<>();
        google.put("id", "google");
        google.put("name", "Google");
        SUPPORTED_PROVIDERS.add(google);
    }

    /**
     * 个人信息（含第三方账号绑定状态）
     */
    @GetMapping
    public AjaxResult profile()
    {
        LoginUser loginUser = getLoginUser();
        SysUser user = loginUser.getUser();
        AjaxResult ajax = AjaxResult.success(user);
        ajax.put("roleGroup", userService.selectUserRoleGroup(loginUser.getUsername()));
        ajax.put("postGroup", userService.selectUserPostGroup(loginUser.getUsername()));
        ajax.put("socialProviders", buildSocialProviders(user.getUserId()));
        return ajax;
    }

    /**
     * 构建第三方账号绑定列表，含真实数据库绑定状态
     */
    private List<Map<String, Object>> buildSocialProviders(Long userId)
    {
        Set<String> boundProviderIds = new HashSet<>();
        Map<String, String> providerLabels = new HashMap<>();
        if (userId != null)
        {
            List<SysUserSocial> list = userSocialMapper.selectListByUserId(userId);
            for (SysUserSocial us : list)
            {
                String p = us.getProvider();
                if (p != null)
                {
                    boundProviderIds.add(p.trim().toLowerCase());
                    String label = parseLabelFromProfileJson(us.getProfileJson());
                    if (label != null)
                    {
                        providerLabels.put(p.trim().toLowerCase(), label);
                    }
                }
            }
        }
        List<Map<String, Object>> result = new ArrayList<>();
        for (Map<String, Object> p : SUPPORTED_PROVIDERS)
        {
            String id = (String) p.get("id");
            String name = (String) p.get("name");
            boolean bound = boundProviderIds.contains(id);
            String label = bound ? providerLabels.getOrDefault(id, "") : "";
            Map<String, Object> item = new HashMap<>();
            item.put("id", id);
            item.put("name", name);
            item.put("bound", bound);
            item.put("label", label);
            result.add(item);
        }
        return result;
    }

    @SuppressWarnings("unchecked")
    private String parseLabelFromProfileJson(String profileJson)
    {
        if (StringUtils.isEmpty(profileJson))
        {
            return null;
        }
        try
        {
            Map<String, Object> m = JSON.parseObject(profileJson, Map.class);
            String email = m != null ? (String) m.get("email") : null;
            if (StringUtils.isNotEmpty(email))
            {
                return email;
            }
            String nickName = m != null ? (String) m.get("nickName") : null;
            return StringUtils.isNotEmpty(nickName) ? nickName : null;
        }
        catch (Exception ignored)
        {
            return null;
        }
    }

    /**
     * 修改用户
     */
    @Log(title = "个人信息", businessType = BusinessType.UPDATE)
    @PutMapping
    public AjaxResult updateProfile(@RequestBody SysUser user)
    {
        LoginUser loginUser = getLoginUser();
        SysUser currentUser = loginUser.getUser();
        currentUser.setNickName(user.getNickName());
        currentUser.setEmail(user.getEmail());
        currentUser.setPhonenumber(user.getPhonenumber());
        currentUser.setSex(user.getSex());
        if (StringUtils.isNotEmpty(user.getPhonenumber()) && !userService.checkPhoneUnique(currentUser))
        {
            return error("修改用户'" + loginUser.getUsername() + "'失败，手机号码已存在");
        }
        if (StringUtils.isNotEmpty(user.getEmail()) && !userService.checkEmailUnique(currentUser))
        {
            return error("修改用户'" + loginUser.getUsername() + "'失败，邮箱账号已存在");
        }
        if (userService.updateUserProfile(currentUser) > 0)
        {
            // 更新缓存用户信息
            tokenService.setLoginUser(loginUser);
            return success();
        }
        return error("修改个人信息异常，请联系管理员");
    }

    /**
     * 重置密码
     */
    @Log(title = "个人信息", businessType = BusinessType.UPDATE)
    @PutMapping("/updatePwd")
    public AjaxResult updatePwd(@RequestBody Map<String, String> params)
    {
        String oldPassword = params.get("oldPassword");
        String newPassword = params.get("newPassword");
        LoginUser loginUser = getLoginUser();
        Long userId = loginUser.getUserId();
        SysUser user = userService.selectUserById(userId);
        String password = user.getPassword();
        if (!SecurityUtils.matchesPassword(oldPassword, password))
        {
            return error("修改密码失败，旧密码错误");
        }
        if (SecurityUtils.matchesPassword(newPassword, password))
        {
            return error("新密码不能与旧密码相同");
        }
        newPassword = SecurityUtils.encryptPassword(newPassword);
        if (userService.resetUserPwd(userId, newPassword) > 0)
        {
            // 更新缓存用户密码&密码最后更新时间
            loginUser.getUser().setPwdUpdateDate(DateUtils.getNowDate());
            loginUser.getUser().setPassword(newPassword);
            tokenService.setLoginUser(loginUser);
            return success();
        }
        return error("修改密码异常，请联系管理员");
    }

    /**
     * 头像上传
     */
    @Log(title = "用户头像", businessType = BusinessType.UPDATE)
    @PostMapping("/avatar")
    public AjaxResult avatar(@RequestParam("avatarfile") MultipartFile file) throws Exception
    {
        if (!file.isEmpty())
        {
            LoginUser loginUser = getLoginUser();
            String avatar = FileUploadUtils.upload(RuoYiConfig.getAvatarPath(), file, MimeTypeUtils.IMAGE_EXTENSION, true);
            if (userService.updateUserAvatar(loginUser.getUserId(), avatar))
            {
                String oldAvatar = loginUser.getUser().getAvatar();
                if (StringUtils.isNotEmpty(oldAvatar))
                {
                    FileUtils.deleteFile(RuoYiConfig.getProfile() + FileUtils.stripPrefix(oldAvatar));
                }
                AjaxResult ajax = AjaxResult.success();
                ajax.put("imgUrl", avatar);
                // 更新缓存用户头像
                loginUser.getUser().setAvatar(avatar);
                tokenService.setLoginUser(loginUser);
                return ajax;
            }
        }
        return error("上传图片异常，请联系管理员");
    }
}
