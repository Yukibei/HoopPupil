package hoop.ballshow.community.service;

import hoop.ballshow.community.domain.BballFileRecord;

import java.util.List;

public interface IBballFileRecordService
{
    int insertBballFileRecord(BballFileRecord bballFileRecord);

    List<BballFileRecord> selectBballFileRecordListByBiz(String bizType, String bizId);

    int bindFilesToBizByUrls(Long uploaderId, String bizType, String bizId, List<String> urls);

    int clearBizBindingByExcludedUrls(String bizType, String bizId, List<String> urls);
}
