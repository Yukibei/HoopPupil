package hoop.ballshow.web.controller.market;

import hoop.ballshow.common.core.controller.BaseController;
import hoop.ballshow.common.core.domain.AjaxResult;
import hoop.ballshow.market.client.ShoeVerifyClient;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.util.Map;

@RestController
@RequestMapping("/market/shoe")
public class ShoeVerifyController extends BaseController
{
    @Autowired
    private ShoeVerifyClient shoeVerifyClient;

    @PreAuthorize("@ss.hasPermi('market:shoe:query')")
    @PostMapping("/verify")
    public AjaxResult verify(@RequestParam(value = "file", required = false) MultipartFile file,
                             @RequestParam(value = "files", required = false) MultipartFile[] files)
    {
        MultipartFile[] verifyFiles = normalizeFiles(file, files);
        if (verifyFiles.length == 0)
        {
            return error("请至少上传一张球鞋图片");
        }

        try
        {
            Map<String, Object> result = shoeVerifyClient.verify(verifyFiles);
            if (result != null)
            {
                return success(result);
            }
            return error("AI 鉴定服务暂时不可用，请稍后重试");
        }
        catch (Exception ex)
        {
            return error("鉴定失败: " + ex.getMessage());
        }
    }

    private MultipartFile[] normalizeFiles(MultipartFile file, MultipartFile[] files)
    {
        if (files != null && files.length > 0)
        {
            return files;
        }
        if (file != null && !file.isEmpty())
        {
            return new MultipartFile[]{file};
        }
        return new MultipartFile[0];
    }
}
