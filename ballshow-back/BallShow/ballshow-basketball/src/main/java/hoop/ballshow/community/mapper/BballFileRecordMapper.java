package hoop.ballshow.community.mapper;

import hoop.ballshow.community.domain.BballFileRecord;
import org.apache.ibatis.annotations.Param;

import java.util.List;

public interface BballFileRecordMapper
{
    int insertBballFileRecord(BballFileRecord bballFileRecord);

    List<BballFileRecord> selectBballFileRecordListByBiz(
        @Param("bizType") String bizType,
        @Param("bizId") String bizId
    );

    int bindFilesToBizByUrls(
        @Param("uploaderId") Long uploaderId,
        @Param("bizType") String bizType,
        @Param("bizId") String bizId,
        @Param("urls") List<String> urls
    );

    int clearBizBindingByExcludedUrls(
        @Param("bizType") String bizType,
        @Param("bizId") String bizId,
        @Param("urls") List<String> urls
    );
}
