package hoop.ballshow.community.service.impl;

import hoop.ballshow.community.domain.BballFileRecord;
import hoop.ballshow.community.mapper.BballFileRecordMapper;
import hoop.ballshow.community.service.IBballFileRecordService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.Collections;
import java.util.List;

@Service
public class BballFileRecordServiceImpl implements IBballFileRecordService
{
    @Autowired
    private BballFileRecordMapper bballFileRecordMapper;

    @Override
    public int insertBballFileRecord(BballFileRecord bballFileRecord)
    {
        return bballFileRecordMapper.insertBballFileRecord(bballFileRecord);
    }

    @Override
    public List<BballFileRecord> selectBballFileRecordListByBiz(String bizType, String bizId)
    {
        return bballFileRecordMapper.selectBballFileRecordListByBiz(bizType, bizId);
    }

    @Override
    public int bindFilesToBizByUrls(Long uploaderId, String bizType, String bizId, List<String> urls)
    {
        if (urls == null || urls.isEmpty())
        {
            return 0;
        }
        return bballFileRecordMapper.bindFilesToBizByUrls(uploaderId, bizType, bizId, urls);
    }

    @Override
    public int clearBizBindingByExcludedUrls(String bizType, String bizId, List<String> urls)
    {
        List<String> retainUrls = urls == null ? Collections.emptyList() : urls;
        return bballFileRecordMapper.clearBizBindingByExcludedUrls(bizType, bizId, retainUrls);
    }
}
