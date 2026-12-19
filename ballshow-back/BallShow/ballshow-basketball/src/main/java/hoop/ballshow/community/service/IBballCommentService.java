package hoop.ballshow.community.service;

import hoop.ballshow.community.domain.BballComment;

import java.util.List;

public interface IBballCommentService
{
    BballComment selectBballCommentByCommentId(Long commentId);

    List<BballComment> selectBballCommentList(BballComment bballComment);

    int insertBballComment(BballComment bballComment);

    int deleteBballCommentByCommentIds(Long[] commentIds);

    BballComment enrichComment(BballComment comment);

    List<BballComment> enrichComments(List<BballComment> comments);
}
